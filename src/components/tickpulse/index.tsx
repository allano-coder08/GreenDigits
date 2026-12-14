import { useEffect, useRef, useState } from 'react';
import { accountInfo, getBalance, placeTrade } from './broker';
import { chainChance, EMPTY_STATS, Engine, TAnalysis, TConfig, TEvent, TStage, TStats } from './engine';
import { Feed } from './feed';
import { INITIAL, ladder, RECOVERY, TContract, TRecoveryChoice, worstCase } from './math';
import './tickpulse.scss';

// Set to true to show the orb on every page while testing.
const SHOW_EVERYWHERE = false;

const STEPS: { id: TStage; label: string }[] = [
    { id: 'scanning', label: 'Scanning' },
    { id: 'taken', label: 'Trade taken' },
    { id: 'closed', label: 'Trade closed' },
];


const onTickPulseTab = () => SHOW_EVERYWHERE || window.location.hash.toLowerCase().includes('tickpulse');

const TickPulse = () => {
    const [onPage, setOnPage] = useState(onTickPulseTab);
    const [open, setOpen] = useState(onTickPulseTab);
    const was = useRef(onTickPulseTab());
    const [initial, setInitial] = useState<TContract>('Under 8');
    const [recovery, setRecovery] = useState<TRecoveryChoice>('Auto');
    const [stake, setStake] = useState(1);
    const [mult, setMult] = useState(2);
    const [tp, setTp] = useState(5);
    const [sl, setSl] = useState(50);
    const [running, setRunning] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [stage, setStage] = useState<TStage>('scanning');

    const [note, setNote] = useState('');
    const [stats, setStats] = useState<TStats>(EMPTY_STATS);
    const [analysis, setAnalysis] = useState<TAnalysis | null>(null);
    const [log, setLog] = useState<string[]>([]);
    const [feed, setFeed] = useState('');
    const [done, setDone] = useState('');
    const [acct, setAcct] = useState(accountInfo);
    const [bal, setBal] = useState<{ balance: number; currency: string } | null>(null);
    const feedRef = useRef<Feed | null>(null);
    const engineRef = useRef<Engine | null>(null);
    const startId = useRef('');

    useEffect(() => {
        const id = setInterval(() => {
            const now = onTickPulseTab();
            if (now && !was.current) setOpen(true);

            was.current = now;
            setOnPage(now);
            const a = accountInfo();
            setAcct(prev => (prev.id === a.id && prev.authorized === a.authorized ? prev : a));
            if (engineRef.current && startId.current && a.id !== startId.current) engineRef.current.stop('Account changed');
        }, 1000);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        if (!open || !acct.authorized) return;
        getBalance()
            .then(setBal)
            .catch(() => undefined);
    }, [open, acct.id, acct.authorized, stats.trades]);


    useEffect(
        () => () => {
            engineRef.current?.stop('Closed');
            feedRef.current?.stop();
        },
        []
    );

    if (!onPage && !running) return null;

    const currency = bal?.currency ?? 'USD';
    const cfg: TConfig = { initial, recovery, stake, mult, tp, sl, minGapMs: 3000, minScore: 1.5 };
    const problem = !acct.authorized
        ? 'Log in to your Deriv account to trade.'
        : !(stake >= 0.35)
          ? 'Minimum stake is 0.35.'

          : !(mult >= 1 && mult <= 5)
            ? 'Martingale must be between 1 and 5.'
            : !(tp > 0)
              ? 'Take profit must be above 0.'
              : !(sl >= stake)
                ? 'Stop loss must be at least the stake.'
                : '';
    const lad = ladder(stake, mult, sl);
    const chance = chainChance(cfg, lad.steps.length);

    const handle = (e: TEvent) => {
        if (e.type === 'stage') {
            setStage(e.stage);
            setNote(e.note);
        } else if (e.type === 'log') {
            setLog(l => [e.text, ...l].slice(0, 80));

        } else if (e.type === 'stats') {
            setStats(e.stats);
        } else if (e.type === 'analysis') {
            setAnalysis(e.analysis);
        } else {
            setRunning(false);
            setDone(e.reason);
            startId.current = '';
            engineRef.current = null;
            feedRef.current?.stop();
        }
    };

    const start = () => {
        if (problem) return;
        setLog([]);

        setStats(EMPTY_STATS);
        setAnalysis(null);
        setDone('');
        setStage('scanning');
        setRunning(true);
        startId.current = acct.id;
        const f = new Feed(
            s => engineRef.current?.onDigit(s),
            st => {
                setFeed(st);
                if (st === 'error') engineRef.current?.stop('Connection lost');
            }
        );
        const e = new Engine(cfg, f.buffers, f, { place: (s, c, st) => placeTrade(s, c, st, currency) }, handle);
        feedRef.current = f;
        engineRef.current = e;

        f.start();
        e.start();
    };

    const onStart = () => {
        if (!acct.demo && !confirming) {
            setConfirming(true);
            return;
        }
        setConfirming(false);
        start();
    };

    const winRate = stats.trades ? Math.round((stats.wins / stats.trades) * 100) : 0;

    return (

        <>
            <button className={`tp__fab ${running ? 'is-running' : ''}`} onClick={() => setOpen(o => !o)} aria-label='TickPulse' aria-expanded={open}>
                <svg viewBox='0 0 24 24' width='30' height='30' aria-hidden='true'>
                    <path d='M2 12h4l2-6 4 12 3-9 2 3h5' fill='none' stroke='#fff' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
                {running && <em>{stats.net.toFixed(2)}</em>}
            </button>

            <section className='tp__panel' style={{ display: open ? undefined : 'none' }} role='dialog' aria-label='TickPulse'>
                <div className='tp__head'>
                    <div>
                        <strong>
                            <i className={`tp__dot ${running ? 'is-busy' : ''}`} />
                            TickPulse
                        </strong>
                        <span className='tp__sub'>Scans all volatilities, then trades the best entry</span>

                    </div>
                    <button className='tp__close' onClick={() => setOpen(false)} aria-label='Close'>
                        ×
                    </button>
                </div>

                <div className='tp__body'>
                    <div className={`tp__acct ${!acct.authorized ? 'is-off' : acct.demo ? 'is-demo' : 'is-real'}`}>
                        <b>{!acct.authorized ? 'NOT LOGGED IN' : acct.demo ? 'DEMO' : 'REAL'}</b>
                        <span>{acct.id}</span>
                        <strong>{bal ? `${bal.currency} ${bal.balance.toFixed(2)}` : ''}</strong>
                    </div>

                    <div className='tp__pair'>
                        <label>
                            Initial tradetype

                            <select value={initial} disabled={running} onChange={e => setInitial(e.target.value as TContract)}>
                                {INITIAL.map(c => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Recovery tradetype
                            <select value={recovery} disabled={running} onChange={e => setRecovery(e.target.value as TRecoveryChoice)}>
                                <option value='Auto'>Auto (best)</option>
                                {RECOVERY.map(c => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                        </label>
                    </div>


                    <div className='tp__grid'>
                        <label>
                            Initial stake ({currency})
                            <input type='number' min='0.35' step='0.01' value={stake} disabled={running} onChange={e => setStake(Number(e.target.value))} />
                        </label>
                        <label>
                            Take profit ({currency})
                            <input type='number' min='0.1' step='0.1' value={tp} disabled={running} onChange={e => setTp(Number(e.target.value))} />
                        </label>
                        <label>
                            Stop loss ({currency})
                            <input type='number' min='1' step='1' value={sl} disabled={running} onChange={e => setSl(Number(e.target.value))} />
                        </label>
                        <label>
                            Martingale ×

                            <input type='number' min='1' max='5' step='0.1' value={mult} disabled={running} onChange={e => setMult(Number(e.target.value))} />
                        </label>
                    </div>

                    {!problem && (
                        <p className='tp__risk'>
                            Stake ladder: <b>{lad.steps.join(' → ')}</b> (total {lad.total.toFixed(2)}). It stops once the next stake would pass your {sl}{' '}
                            limit. Losing {lad.steps.length} in a row starts on about <b>{(chance * 100).toFixed(2)}%</b> of initial trades and costs{' '}
                            <b>{lad.total.toFixed(2)}</b>.
                        </p>
                    )}
                    {problem && <p className='tp__error'>{problem}</p>}

                    <div className='tp__steps'>
                        {STEPS.map((s, i) => {
                            const cur = STEPS.findIndex(x => x.id === stage);

                            const state = !running ? 'idle' : stage === 'closed' || i < cur ? 'done' : i === cur ? 'active' : 'idle';
                            return (
                                <div key={s.id} className={`tp__step is-${state}`}>
                                    <span className='tp__stepdot'>{state === 'done' ? '✓' : ''}</span>
                                    {s.label}
                                </div>
                            );
                        })}
                    </div>
                    <p className={`tp__note ${running && note === 'Trade won' ? 'is-won' : ''} ${running && note === 'Trade lost' ? 'is-lost' : ''}`}>
                        {running ? note || 'Starting...' : done || 'Press Start to scan all markets and trade the best entry.'}
                        {running && feed === 'connecting' ? ' · connecting' : ''}
                    </p>

                    {analysis && (
                        <div className='tp__analysis'>

                            <strong>{analysis.market}</strong>
                            <p>
                                {initial} loses on {analysis.losing.join(', ')}. Last 100 ticks: <b>{analysis.lostCount}</b> of them (normal{' '}
                                {analysis.expected.toFixed(0)}). Payout {analysis.initialPayout.toFixed(2)} ({analysis.initialLive ? 'live' : 'estimate'}).
                            </p>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Recovery</th>
                                        <th>Payout</th>
                                        <th>Steps covered</th>
                                        <th>Cold z</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {analysis.rows.map(r => (

                                        <tr key={r.contract} className={r.best ? 'is-best' : ''}>
                                            <td>
                                                {r.contract}
                                                {r.best ? ' ★' : ''}
                                            </td>
                                            <td>
                                                {r.payout.toFixed(2)} <small>{r.live ? 'live' : 'est.'}</small>
                                            </td>
                                            <td>
                                                {r.cover} of {analysis.maxSteps}
                                            </td>
                                            <td>{r.cold.toFixed(1)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <small>
                                Ranked by steps covered, then payout, then cold digits. Cold digits are context, not a prediction. All four win 50% of the
                                time.
                            </small>
                        </div>
                    )}

                    <div className='tp__stats'>
                        <div>
                            Trades<b>{stats.trades}</b>
                        </div>
                        <div>
                            Win rate<b>{winRate}%</b>
                        </div>
                        <div>
                            Net<b>{stats.net.toFixed(2)}</b>

                        </div>
                        <div>
                            Top stake<b>{stats.maxStake.toFixed(2)}</b>
                        </div>
                    </div>

                    {confirming && !running && (
                        <p className='tp__confirm'>
                            You are about to trade REAL money on {acct.id}. Worst case at these settings: {worstCase(stake, mult, lad.steps.length).toFixed(2)}{' '}
                            {currency}. Press Confirm &amp; Start to continue.
                        </p>
                    )}

                    {running ? (
                        <button className='tp__btn tp__btn--stop' onClick={() => engineRef.current?.stop()}>
                            Stop

                        </button>
                    ) : (
                        <button className='tp__btn tp__btn--go' onClick={onStart} disabled={!!problem}>
                            {confirming ? 'Confirm & Start' : 'Start'}
                        </button>
                    )}

                    {log.length > 0 && (
                        <ul className='tp__log'>
                            {log.map((l, i) => (
                                <li key={`${i}-${l}`}>{l}</li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>

        </>
    );
};

export default TickPulse;

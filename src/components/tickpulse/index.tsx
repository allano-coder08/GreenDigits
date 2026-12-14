import { useEffect, useRef, useState } from 'react';
import { accountInfo, getBalance, placeTrade } from './broker';
import { Engine, EMPTY_STATS, TAnalysis, TEvent, TStage, TStats } from './engine';
import { Feed } from './feed';
import { INITIAL, ladder, RECOVERY, TContract, TRecoveryChoice, winProb } from './math';
import './tickpulse-page.scss';

const STEPS: { id: TStage; label: string }[] = [
    { id: 'scanning', label: 'Scanning' },
    { id: 'taken', label: 'Trade taken' },
    { id: 'closed', label: 'Trade closed' },
];

const onTickPulseTab = () => window.location.hash.toLowerCase().includes('tickpulse');

// The page sits exactly between the tab bar and the bottom run bar, so nothing else on the screen is covered.
const measure = () => {
    const bar = document.querySelector('[role="tablist"]') as HTMLElement | null;
    const top = bar && bar.getBoundingClientRect().height > 0 ? Math.max(bar.getBoundingClientRect().bottom, 0) : 140;
    return { top, bottom: 52 };
};

const Chevron = () => (
    <svg viewBox='0 0 24 24' width='18' height='18' aria-hidden='true'>
        <path d='m6 9 6 6 6-6' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
);

// [top %, width px, seconds per pass, delay]
const STREAKS = [
    [22, 70, 9, 0],
    [52, 50, 7, -3],
    [40, 90, 11, -5],
    [66, 60, 8, -2],
    [78, 45, 6, -4],
    [30, 80, 10, -7],
    [60, 55, 12, -1],
];

// Decorative live-signal strip: always in motion, faster while a session is running.
const Strip = ({ running }: { running: boolean }) => (
    <div className={`tpg__strip ${running ? 'is-running' : ''}`} aria-hidden='true'>
        <svg viewBox='0 0 1000 100' preserveAspectRatio='none'>
            <defs>
                <linearGradient id='tpg-g1' x1='0' x2='1'>
                    <stop offset='0' stopColor='#8b7cf6' />
                    <stop offset='1' stopColor='#19b9d6' />
                </linearGradient>
                <linearGradient id='tpg-g2' x1='0' x2='1'>
                    <stop offset='0' stopColor='#19b9d6' />
                    <stop offset='1' stopColor='#4fd9c4' />
                </linearGradient>
            </defs>
            <g className='tpg__flow tpg__flow--a'>
                <path className='tpg__wave' d='M0 50 q125 -62 250 0 t250 0 t250 0 t250 0 t250 0 t250 0 t250 0 t250 0' />
            </g>
            <g className='tpg__flow tpg__flow--b'>
                <path className='tpg__wave tpg__wave--b' d='M0 56 q125 56 250 0 t250 0 t250 0 t250 0 t250 0 t250 0 t250 0 t250 0' />
            </g>
            <path className='tpg__dashes' d='M0 50 q125 -62 250 0 t250 0 t250 0 t250 0' />
            <path className='tpg__dashes tpg__dashes--b' d='M0 58 q125 50 250 0 t250 0 t250 0 t250 0' />
        </svg>
        {STREAKS.map(([top, width, dur, delay], n) => (
            <span
                key={n}
                className={`tpg__streak tpg__streak--${n % 3}`}
                style={{ top: `${top}%`, width, animationDelay: `${delay}s`, ['--dur' as string]: `${dur}s` }}
            />
        ))}
        <i className='tpg__float tpg__float--1' />
        <i className='tpg__float tpg__float--2' />
        <i className='tpg__float tpg__float--3' />
        <span className='tpg__ring'>
            <i />
            <i />
        </span>
    </div>
);

const TickPulse = () => {
    const [visible, setVisible] = useState(onTickPulseTab);
    const [frame, setFrame] = useState({ top: 140, bottom: 52 });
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
    const [feedStatus, setFeedStatus] = useState('');
    const [stopReason, setStopReason] = useState('');
    const [acct, setAcct] = useState(accountInfo());
    const [bal, setBal] = useState<{ balance: number; currency: string } | null>(null);
    const engine = useRef<Engine | null>(null);
    const feed = useRef<Feed | null>(null);
    const runAcct = useRef('');

    // Follow the URL hash, the account, and the screen layout.
    useEffect(() => {
        const t = setInterval(() => {
            setVisible(onTickPulseTab());
            setFrame(f => {
                const m = measure();
                return Math.abs(m.top - f.top) < 1 ? f : m;
            });
            const a = accountInfo();
            setAcct(p => (p.id === a.id && p.authorized === a.authorized ? p : a));
            if (engine.current && runAcct.current && a.id !== runAcct.current) engine.current.stop('Account changed');
        }, 800);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        if (visible && acct.authorized) getBalance().then(setBal).catch(() => undefined);
    }, [visible, acct.id, acct.authorized, stats.trades]);

    useEffect(
        () => () => {
            engine.current?.stop('Closed');
            feed.current?.stop();
        },
        []
    );

    if (!visible) return null;

    const currency = bal?.currency ?? 'USD';
    const plan = ladder(stake, mult, sl);
    const chain =
        (1 - winProb(initial)) *
        Math.pow(1 - winProb(recovery === 'Auto' ? 'Over 4' : recovery), Math.max(0, plan.steps.length - 1));
    const error = !acct.authorized
        ? 'Log in to your Deriv account to trade.'
        : stake < 0.35
          ? 'Minimum stake is 0.35.'
          : mult < 1 || mult > 5
            ? 'Martingale must be between 1 and 5.'
            : tp <= 0
              ? 'Take profit must be above 0.'
              : sl < stake
                ? 'Stop loss must be at least the stake.'
                : '';
    const worst = mult === 1 ? stake * plan.steps.length : (stake * (Math.pow(mult, plan.steps.length) - 1)) / (mult - 1);
    const winRate = stats.trades ? Math.round((stats.wins / stats.trades) * 100) : 0;

    const onEvent = (e: TEvent) => {
        if (e.type === 'stage') {
            setStage(e.stage);
            setNote(e.note);
        } else if (e.type === 'log') setLog(l => [e.text, ...l].slice(0, 80));
        else if (e.type === 'stats') setStats(e.stats);
        else if (e.type === 'analysis') setAnalysis(e.analysis);
        else {
            setRunning(false);
            setStopReason(e.reason);
            runAcct.current = '';
            engine.current = null;
            feed.current?.stop();
        }
    };

    const start = () => {
        if (error) return;
        setLog([]);
        setStats(EMPTY_STATS);
        setAnalysis(null);
        setStopReason('');
        setStage('scanning');
        setRunning(true);
        runAcct.current = acct.id;
        const f = new Feed(
            s => engine.current?.onDigit(s),
            s => {
                setFeedStatus(s);
                if (s === 'error') engine.current?.stop('Connection lost');
            }
        );
        const cfg = { initial, recovery, stake, mult, tp, sl, minGapMs: 3000, minScore: 1.5 };
        const en = new Engine(cfg, f.buffers, f, { place: (s, c, st) => placeTrade(s, c, st, currency) }, onEvent);
        feed.current = f;
        engine.current = en;
        f.start();
        en.start();
    };

    const onStart = () => {
        if (acct.demo || confirming) {
            setConfirming(false);
            start();
        } else setConfirming(true);
    };

    const num = (set: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => set(Number(e.target.value));
    const stepIndex = STEPS.findIndex(s => s.id === stage);

    return (
        <div className='tpg' style={{ top: frame.top, bottom: frame.bottom }}>
            <div className='tpg__wrap'>
                <section className={`tpg__card ${running ? 'is-running' : ''}`}>
                    <header className='tpg__top'>
                        <div className='tpg__title'>
                            <i className={`tpg__dot ${running ? 'is-busy' : ''}`} />
                            <div>
                                <strong>TickPulse</strong>
                                <span>Scans all volatilities, then trades the best entry</span>
                            </div>
                        </div>
                        <div className={`tpg__acct ${!acct.authorized ? 'is-off' : acct.demo ? 'is-demo' : 'is-real'}`}>
                            <b>{acct.authorized ? (acct.demo ? 'DEMO' : 'REAL') : 'NOT LOGGED IN'}</b>
                            <span>{acct.id}</span>
                            {bal && (
                                <strong>
                                    {bal.currency} {bal.balance.toFixed(2)}
                                </strong>
                            )}
                        </div>
                    </header>

                    <div className='tpg__pair'>
                        <label>
                            <span className='tpg__label'>
                                Initial tradetype <small>1 tick</small>
                            </span>
                            <span className='tpg__select'>
                                <select value={initial} disabled={running} onChange={e => setInitial(e.target.value as TContract)}>
                                    {INITIAL.map(c => (
                                        <option key={c}>{c}</option>
                                    ))}
                                </select>
                                <Chevron />
                            </span>
                        </label>
                        <label>
                            <span className='tpg__label'>
                                Recovery tradetype <small>Martingale recovery</small>
                            </span>
                            <span className='tpg__select'>
                                <select value={recovery} disabled={running} onChange={e => setRecovery(e.target.value as TRecoveryChoice)}>
                                    <option value='Auto'>Auto (best)</option>
                                    {RECOVERY.map(c => (
                                        <option key={c}>{c}</option>
                                    ))}
                                </select>
                                <Chevron />
                            </span>
                        </label>
                    </div>

                    <Strip running={running} />

                    <h3 className='tpg__h'>Session limits</h3>
                    <div className='tpg__limits'>
                        <label>
                            <span>Initial stake</span>
                            <div>
                                <input type='number' min='0.35' step='0.01' value={stake} disabled={running} onChange={num(setStake)} />
                                <em>{currency}</em>
                            </div>
                        </label>
                        <label>
                            <span>Take profit</span>
                            <div>
                                <input type='number' min='0.1' step='0.1' value={tp} disabled={running} onChange={num(setTp)} />
                                <em>{currency}</em>
                            </div>
                        </label>
                        <label>
                            <span>Stop loss</span>
                            <div>
                                <input type='number' min='1' step='1' value={sl} disabled={running} onChange={num(setSl)} />
                                <em>{currency}</em>
                            </div>
                        </label>
                        <label>
                            <span>Martingale</span>
                            <div>
                                <input type='number' min='1' max='5' step='0.1' value={mult} disabled={running} onChange={num(setMult)} />
                                <em>x</em>
                            </div>
                        </label>
                    </div>

                    {running && (
                        <div className='tpg__track'>
                            <div className='tpg__steps'>
                                {STEPS.map((st, i) => {
                                    const state = stage === 'closed' || i < stepIndex ? 'done' : i === stepIndex ? 'active' : 'idle';
                                    return (
                                        <div key={st.id} className={`tpg__step is-${state}`}>
                                            <span className='tpg__stepicon'>
                                                {state === 'active' && i === 0 ? (
                                                    <i className='tpg__spin' />
                                                ) : i === 0 ? (
                                                    <svg viewBox='0 0 24 24' width='22' height='22'><circle cx='12' cy='12' r='7' fill='none' stroke='currentColor' strokeWidth='2' /></svg>
                                                ) : i === 1 ? (
                                                    <svg viewBox='0 0 24 24' width='22' height='22'><path d='M8 6v12M12 4v16M16 8v8' stroke='currentColor' strokeWidth='2.4' strokeLinecap='round' /></svg>
                                                ) : (
                                                    <svg viewBox='0 0 24 24' width='22' height='22'><path d='m6 12 4 4 8-8' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' /></svg>
                                                )}
                                            </span>
                                            {st.label}
                                        </div>
                                    );
                                })}
                            </div>
                            <p className={`tpg__note ${note === 'Trade won' ? 'is-won' : ''} ${note === 'Trade lost' ? 'is-lost' : ''}`}>
                                {note || 'Starting...'}
                                {feedStatus === 'connecting' ? ' · connecting' : ''}
                            </p>
                        </div>
                    )}

                    {running ? null : error ? (
                        <p className='tpg__error'>{error}</p>
                    ) : (
                        <p className='tpg__risk'>
                            Stake ladder: <b>{plan.steps.join(' → ')}</b> (total {plan.total.toFixed(2)}). It stops once the next
                            stake would pass your {sl} limit. Losing {plan.steps.length} in a row starts on about{' '}
                            <b>{(chain * 100).toFixed(2)}%</b> of initial trades and costs <b>{plan.total.toFixed(2)}</b>.
                        </p>
                    )}

                    {confirming && !running && (
                        <p className='tpg__confirm'>
                            You are about to trade REAL money on {acct.id}. Worst case at these settings: {worst.toFixed(2)} {currency}.
                            Press Confirm and start to continue.
                        </p>
                    )}

                    {running ? (
                        <button className='tpg__btn tpg__btn--stop' onClick={() => engine.current?.stop()}>
                            <svg viewBox='0 0 24 24' width='18' height='18' aria-hidden='true'>
                                <rect x='5' y='5' width='14' height='14' rx='2' fill='none' stroke='currentColor' strokeWidth='2' />
                            </svg>
                            Stop
                        </button>
                    ) : (
                        <button className='tpg__btn' onClick={onStart} disabled={!!error}>
                            <svg viewBox='0 0 24 24' width='18' height='18' aria-hidden='true'>
                                <path d='M8 5v14l11-7z' fill='none' stroke='currentColor' strokeWidth='2' strokeLinejoin='round' />
                            </svg>
                            {confirming ? 'Confirm and start' : 'Start automated trading'}
                        </button>
                    )}
                </section>

                {(running || stats.trades > 0 || log.length > 0 || stopReason) && (
                    <section className='tpg__card tpg__live'>
                            <div className='tpg__stats'>
                            <div>Trades<b>{stats.trades}</b></div>
                            <div>Win rate<b>{winRate}%</b></div>
                            <div>Net<b className={stats.net >= 0 ? 'is-won' : 'is-lost'}>{stats.net.toFixed(2)}</b></div>
                            <div>Top stake<b>{stats.maxStake.toFixed(2)}</b></div>
                        </div>

                        {analysis && (
                            <div className='tpg__analysis'>
                                <strong>{analysis.market}</strong>
                                <p>
                                    {initial} loses on {analysis.losing.join(', ')}. Last 100 ticks: <b>{analysis.lostCount}</b> of them
                                    (normal {analysis.expected.toFixed(0)}). Payout {analysis.initialPayout.toFixed(2)} (
                                    {analysis.initialLive ? 'live' : 'estimate'}).
                                </p>
                                <table>
                                    <thead>
                                        <tr><th>Recovery</th><th>Payout</th><th>Steps covered</th><th>Cold z</th></tr>
                                    </thead>
                                    <tbody>
                                        {analysis.rows.map(r => (
                                            <tr key={r.contract} className={r.best ? 'is-best' : ''}>
                                                <td>{r.contract}{r.best ? ' ★' : ''}</td>
                                                <td>{r.payout.toFixed(2)} <small>{r.live ? 'live' : 'est.'}</small></td>
                                                <td>{r.cover} of {analysis.maxSteps}</td>
                                                <td>{r.cold.toFixed(1)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <small>Ranked by steps covered, then payout, then cold digits. Cold digits are context, not a prediction.</small>
                            </div>
                        )}

                        {log.length > 0 && (
                            <ul className='tpg__log'>
                                {log.map((l, i) => (
                                    <li key={`${i}-${l}`}>{l}</li>
                                ))}
                            </ul>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
};

export default TickPulse;

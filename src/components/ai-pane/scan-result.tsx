import { useState } from 'react';
import { backtest } from './backtest';
import DigitBars from './digit-bars';
import { marketName } from './digit-feed';
import { TPick } from './digit-stats';
import { loadBot } from './load-bot';
import { TSettings, worstCase } from './risk';
import { TAccount } from './scanner-form';

type TProps = {
    picks: TPick[];
    settings: TSettings;
    account: TAccount;
    onNew: () => void;
    onClose: () => void;

};

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

const ScanResult = ({ picks, settings, account, onNew, onClose }: TProps) => {
    const [selected, setSelected] = useState(0);
    const [confirm, setConfirm] = useState(false);
    const [message, setMessage] = useState('');
    const [bt, setBt] = useState<ReturnType<typeof backtest> | null>(null);
    const pick = picks[selected];
    const worst = worstCase(settings.stake, settings.mult, settings.sl);

    if (!pick) {
        return (
            <div className='gd-scan'>
                <p className='gd-scan__error'>No suitable market found right now.</p>

                <div className='gd-scan__actions'>
                    <button className='gd-scan__btn gd-scan__btn--primary' onClick={onNew}>
                        New Scan
                    </button>
                </div>
            </div>
        );
    }

    const pLose = 1 - pick.base;
    const chain = pick.recovery && pick.recoveryWin !== undefined
        ? pLose * Math.pow(1 - pick.recoveryWin, settings.sl - 1)
        : Math.pow(pLose, settings.sl);

    const go = async (run: boolean) => {
        if (run && account.type === 'real' && !confirm) {

            setConfirm(true);
            return;
        }
        try {
            await loadBot(pick, settings, run);
            setMessage(run ? 'Bot loaded and started.' : 'Bot loaded. Press Run when you are ready.');
            setTimeout(onClose, 1200);
        } catch (e) {
            setMessage((e as Error).message);
        }
        setConfirm(false);
    };

    return (
        <div className='gd-scan'>
            <div className='gd-scan__card'>

                <h4>{selected === 0 ? 'Best match right now' : 'Selected match'}</h4>
                <div className='gd-scan__row'>
                    <strong>{marketName(pick.symbol)}</strong>
                    <span className='gd-scan__pill'>
                        {pick.contract}
                        {pick.recovery ? ` → Recovery ${pick.recovery}` : ''}
                    </span>
                </div>

                <DigitBars counts={pick.counts100} last={pick.last} losing={pick.losing} />
                <div className='gd-bars__legend'>
                    <span><i style={{ background: '#1fb36b' }} />Hottest</span>
                    <span><i style={{ background: '#3b82f6' }} />2nd</span>
                    <span><i style={{ background: '#f5b301' }} />2nd coldest</span>
                    <span><i style={{ background: '#e5484d' }} />Coldest</span>
                    <span>Underlined = losing digits</span>

                </div>

                <div className='gd-scan__stats'>
                    <div>Last 100 win rate<b>{pct(pick.rate)}</b></div>
                    <div>Normal<b>{pct(pick.base)}</b></div>
                    <div>Signal<b>{pick.label} (z={pick.z.toFixed(1)})</b></div>
                </div>
                <ul className='gd-scan__checks'>
                    <li className={pick.z1000 > 0 ? 'ok' : 'no'}>1000-tick check: {pick.z1000 > 0 ? 'agrees' : 'does not agree'} (z={pick.z1000.toFixed(1)})</li>
                    <li className={pick.stable ? 'ok' : 'no'}>Stability: {pick.stable ? 'cold in both halves of the 100 ticks' : 'came from one burst'}</li>
                    <li className={pick.ready ? 'ok' : 'no'}>Entry: {pick.entry} ({pick.ready ? 'ready now' : 'wait'})</li>
                </ul>
                <small>Recent frequency, not a prediction. Digits are random, so a hot or cold digit is no more likely to come next.</small>
            </div>

            {picks.length > 1 && (

                <ul className='gd-scan__alts'>
                    {picks.map((p, i) => (
                        <li key={`${p.symbol}-${p.contract}`}>
                            <button className={i === selected ? 'is-active' : ''} onClick={() => { setSelected(i); setBt(null); }}>
                                <span>{marketName(p.symbol)} · {p.contract}</span>
                                <span>score {p.score.toFixed(1)}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className='gd-scan__risk'>
                {pick.recovery && (
                    <p>
                        If a trade loses, the next one switches to <b>{pick.recovery}</b> (about {pct(pick.recoveryWin ?? 0)} win chance). Recovery

                        raises risk and does not change the long-run odds.
                    </p>
                )}
                <p>
                    Chance of hitting your stop-loss in one run ({settings.sl} losses): <b>about {(chain * 100).toFixed(2)}%</b>. Worst case at these
                    settings: <b>${worst.toFixed(2)}</b>.
                </p>
            </div>

            <div className='gd-scan__actions'><button className='gd-scan__btn' onClick={() => setBt(backtest(pick, 100))}>Quick test (100 ticks)</button><button className='gd-scan__btn' onClick={() => setBt(backtest(pick, 1000))}>Full test (1000 ticks)</button></div>
            {bt && (
                <p className='gd-scan__note'>
                    The rule fired {bt.fires} times and won {bt.wins} ({bt.fires ? pct(bt.rate) : 'n/a'}) against a normal {pct(pick.base)}
                    {bt.fires ? ` (z=${bt.z.toFixed(1)})` : ''}. {Math.abs(bt.z) < 2 ? 'No meaningful edge over normal odds.' : 'Larger gap, but this market and contract were picked from the same data, so treat it as optimistic.'}
                </p>
            )}


            {confirm && (
                <p className='gd-scan__error'>
                    You are about to trade REAL money. Worst case: ${worst.toFixed(2)}. Press Confirm &amp; Run to continue.
                </p>
            )}
            {message && <p className='gd-scan__note'>{message}</p>}

            <div className='gd-scan__actions gd-scan__actions--3'>
                <button className='gd-scan__btn' onClick={onNew}>New Scan</button>
                <button className='gd-scan__btn gd-scan__btn--green' onClick={() => go(false)}>Load only</button>
                <button className='gd-scan__btn gd-scan__btn--primary' onClick={() => go(true)}>{confirm ? 'Confirm & Run' : 'Load & Run'}</button>
            </div>
        </div>
    );
};


export default ScanResult;

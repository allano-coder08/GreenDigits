import { useState } from 'react';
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
                <div className='gd-scan__stats'>

                    <div>
                        Recent
                        <b>{pct(pick.rate)}</b>
                    </div>
                    <div>
                        Expected
                        <b>{pct(pick.base)}</b>
                    </div>
                    <div>
                        Signal
                        <b>
                            {pick.label} (z={pick.z.toFixed(1)})
                        </b>
                    </div>
                </div>
                <small>Last {pick.n} ticks. Recent frequency, not a prediction.</small>

            </div>

            {picks.length > 1 && (
                <ul className='gd-scan__alts'>
                    {picks.map((p, i) => (
                        <li key={`${p.symbol}-${p.contract}`}>
                            <button className={i === selected ? 'is-active' : ''} onClick={() => setSelected(i)}>
                                <span>
                                    {marketName(p.symbol)} · {p.contract}
                                </span>
                                <span>z={p.z.toFixed(1)}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}


            <p className='gd-scan__risk'>
                Worst case at these settings: <b>${worst.toFixed(2)}</b>. Stake {settings.stake}, ×{settings.mult}, stop after{' '}
                {settings.sl} losses.
            </p>

            {confirm && (
                <p className='gd-scan__error'>
                    You are about to trade REAL money. Worst case: ${worst.toFixed(2)}. Press Load &amp; Run again to confirm.
                </p>
            )}
            {message && <p className='gd-scan__note'>{message}</p>}

            <div className='gd-scan__actions gd-scan__actions--3'>
                <button className='gd-scan__btn' onClick={onNew}>
                    New Scan

                </button>
                <button className='gd-scan__btn gd-scan__btn--green' onClick={() => go(false)}>
                    Load only
                </button>
                <button className='gd-scan__btn gd-scan__btn--primary' onClick={() => go(true)}>
                    {confirm ? 'Confirm & Run' : 'Load & Run'}
                </button>
            </div>
        </div>
    );
};

export default ScanResult;
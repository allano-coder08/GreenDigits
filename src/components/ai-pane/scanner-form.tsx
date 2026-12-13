import { TSettings, validate, worstCase } from './risk';

export type TAccount = { type: 'demo' | 'real'; balance: string; currency: string };

type TProps = {
    settings: TSettings;
    account: TAccount;
    onChange: (s: TSettings) => void;
    onScan: () => void;
    onCancel: () => void;
    scanning: boolean;
    progress: number;
    error: string;
};

const TYPES: { id: TSettings['type']; label: string }[] = [

    { id: 'matches_differs', label: 'Matches / Differs' },
    { id: 'even_odd', label: 'Even / Odd' },
    { id: 'over_under', label: 'Over / Under' },
    { id: 'rise_fall', label: 'Rise / Fall' },
];

const ScannerForm = ({ settings, account, onChange, onScan, onCancel, scanning, progress, error }: TProps) => {
    const problem = validate(settings);
    const set = (k: keyof TSettings, v: string) => onChange({ ...settings, [k]: Number(v) });

    return (
        <div className='gd-scan'>
            <div className='gd-scan__account'>
                <span>Trading account</span>
                <div>
                    <b className={`gd-scan__tag gd-scan__tag--${account.type}`}>{account.type.toUpperCase()}</b>

                    <strong>
                        {account.currency} {account.balance}
                    </strong>
                </div>
            </div>

            <label className='gd-scan__label'>Trade type</label>
            <div className='gd-scan__types'>
                {TYPES.map(t => (
                    <button
                        key={t.id}
                        className={settings.type === t.id ? 'is-active' : ''}
                        onClick={() => onChange({ ...settings, type: t.id })}
                        disabled={scanning}
                    >
                        {t.label}

                    </button>
                ))}
            </div>

            <div className='gd-scan__grid'>
                <label>
                    Stake (= initial)
                    <input type='number' min='0.35' step='0.01' value={settings.stake} onChange={e => set('stake', e.target.value)} />
                </label>
                <label>
                    Martingale × (1 = off)
                    <input type='number' min='1' max='5' step='0.1' value={settings.mult} onChange={e => set('mult', e.target.value)} />
                </label>
                <label>
                    Take Profit ($)
                    <input type='number' min='0.1' step='0.1' value={settings.tp} onChange={e => set('tp', e.target.value)} />

                </label>
                <label>
                    Stop Loss (no. of losses, max 8)
                    <input type='number' min='1' max='8' step='1' value={settings.sl} onChange={e => set('sl', e.target.value)} />
                </label>
            </div>

            {!problem && (
                <p className='gd-scan__risk'>
                    Worst case at these settings: <b>${worstCase(settings.stake, settings.mult, settings.sl).toFixed(2)}</b> (
                    {settings.sl} losses in a row)
                </p>
            )}
            {(problem || error) && <p className='gd-scan__error'>{problem || error}</p>}

            <div className='gd-scan__multi'>

                <strong>Multi-Market Scan</strong>
                <span>{scanning ? `Reading ticks... ${progress}%` : 'Scanning all 10 volatility markets'}</span>
                {scanning && (
                    <div className='gd-scan__progress'>
                        <i style={{ width: `${progress}%` }} />
                    </div>
                )}
            </div>

            <div className='gd-scan__actions'>
                <button className='gd-scan__btn' onClick={onCancel}>
                    Cancel
                </button>
                <button className='gd-scan__btn gd-scan__btn--primary' onClick={onScan} disabled={scanning || !!problem}>
                    {scanning ? 'Scanning...' : 'Scan Markets'}
                </button>

            </div>
        </div>
    );
};

export default ScannerForm;
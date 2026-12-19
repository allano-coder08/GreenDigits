import { useState } from 'react';
import { marketName } from '@/components/ai-pane/digit-feed';
import { analyse, TKind, useScan } from './stats';
import Shell, { goTo } from './ui';

const PulseScanner = () => {
    const [kind, setKind] = useState<TKind>('evenodd');
    const { data, busy, err, at, run } = useScan();
    const rows = data
        ? Object.entries(data)
              .map(([id, d]) => ({ id, a: analyse(d, kind) }))
              .filter(r => r.a)
              .sort((x, y) => (y.a?.z ?? 0) - (x.a?.z ?? 0))
        : [];
    return (
        <Shell title='Pulse AI Scanner' sub='Compares the last 100 ticks of every volatility market. It only shows signals and never places trades.'>
            <div className='gdt__bar'>
                <div className='gdt__seg'>
                    {(['evenodd', 'overunder'] as TKind[]).map(k => (
                        <button key={k} className={k === kind ? 'is-on' : ''} onClick={() => setKind(k)}>
                            {k === 'evenodd' ? 'Even / Odd' : 'Over 4 / Under 5'}
                        </button>
                    ))}
                </div>
                <button className='gdt__btn' disabled={busy} onClick={run}>
                    {busy ? 'Scanning…' : data ? 'Scan again' : 'Scan markets'}
                </button>
                {at && <span className='gdt__muted'>Updated {at}</span>}
            </div>
            {err && <p className='gdt__err'>{err}</p>}
            {rows.length > 0 && (
                <div className='gdt__scroll'>
                    <table className='gdt__table'>
                        <thead>
                            <tr><th>Market</th><th>Last</th><th>Streak</th><th>Leaning</th><th>Strength</th></tr>
                        </thead>
                        <tbody>
                            {rows.map(({ id, a }) => (
                                <tr key={id}>
                                    <td>{marketName(id)}</td>
                                    <td>{a?.last}</td>
                                    <td>{a?.streak} {a?.parity}</td>
                                    <td><strong>{a?.side}</strong></td>
                                    <td><i className='gdt__meter'><b style={{ width: `${Math.max(4, Math.min(100, ((a?.z ?? 0) / 3) * 100))}%` }} /></i> {a?.z.toFixed(1)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <p className='gdt__muted'>Strength = how rarely the opposite side appeared in the last 100 ticks. A high value can still be chance.</p>
            <button className='gdt__btn gdt__btn--ghost' onClick={() => goTo('scan_trade')}>Open Scan &amp; Trade</button>
        </Shell>
    );
};

export default PulseScanner;

import { useState } from 'react';
import { marketName } from '@/components/ai-pane/digit-feed';
import { analyse, TKind, useScan } from './stats';
import Shell, { goTo } from './ui';

const LABELS = ['Cold last 100', 'Cold last 1000', 'Stable both halves', 'Last tick wins'];

const Confluence = () => {
    const [kind, setKind] = useState<TKind>('evenodd');
    const [min, setMin] = useState(3);
    const { data, busy, err, at, run } = useScan();
    const rows = data
        ? Object.entries(data)
              .map(([id, d]) => ({ id, a: analyse(d, kind) }))
              .filter(r => r.a)
              .sort((x, y) => (y.a?.agree ?? 0) - (x.a?.agree ?? 0) || (y.a?.z ?? 0) - (x.a?.z ?? 0))
        : [];
    const ok = rows.filter(r => (r.a?.agree ?? 0) >= min).length;
    return (
        <Shell title='Confluence AI' sub='Only flags a market when several independent checks agree. Stricter filtering, not a guarantee.'>
            <div className='gdt__bar'>
                <div className='gdt__seg'>
                    {(['evenodd', 'overunder'] as TKind[]).map(k => (
                        <button key={k} className={k === kind ? 'is-on' : ''} onClick={() => setKind(k)}>
                            {k === 'evenodd' ? 'Even / Odd' : 'Over 4 / Under 5'}
                        </button>
                    ))}
                </div>
                <label className='gdt__field'>
                    Signals required: <b>{min} of 4</b>
                    <input type='range' min={1} max={4} value={min} onChange={e => setMin(Number(e.target.value))} />
                </label>
                <button className='gdt__btn' disabled={busy} onClick={run}>
                    {busy ? 'Checking…' : data ? 'Check again' : 'Check markets'}
                </button>
                {at && <span className='gdt__muted'>Updated {at}</span>}
            </div>
            {err && <p className='gdt__err'>{err}</p>}
            {rows.length > 0 && (
                <>
                    <p className='gdt__muted'>{ok} of {rows.length} markets meet {min} of 4 checks.</p>
                    <div className='gdt__scroll'>
                        <table className='gdt__table'>
                            <thead>
                                <tr><th>Market</th><th>Side</th>{LABELS.map(l => <th key={l}>{l}</th>)}<th>Agree</th></tr>
                            </thead>
                            <tbody>
                                {rows.map(({ id, a }) => (
                                    <tr key={id} className={(a?.agree ?? 0) >= min ? 'is-hit' : ''}>
                                        <td>{marketName(id)}</td>
                                        <td><strong>{a?.side}</strong></td>
                                        {a?.checks.map((c, i) => <td key={i} className={c ? 'gdt__pass' : 'gdt__fail'}>{c ? '✓' : '✗'}</td>)}
                                        <td><strong>{a?.agree}/4</strong></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
            <button className='gdt__btn gdt__btn--ghost' onClick={() => goTo('scan_trade')}>Open Scan &amp; Trade</button>
        </Shell>
    );
};

export default Confluence;

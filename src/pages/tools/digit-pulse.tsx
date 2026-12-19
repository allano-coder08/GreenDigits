import { Fragment, useEffect, useMemo, useState } from 'react';
import { MARKETS } from '@/components/tickpulse/markets';
import { analyse, atLeast, dayStartEpoch, expected, TParity, TSeries, TStreak } from './streak-math';
import { fetchToday } from './streaks';
import './digit-pulse.scss';

const LENGTHS = [3, 5, 8, 10, 12, 15, 17, 20];
const hhmm = (t: number) => new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const hms = (t: number) => new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const useCountUp = (to: number) => {
    const [v, setV] = useState(0);
    useEffect(() => {
        let raf = 0;
        const t0 = performance.now();
        const step = (t: number) => {
            const p = Math.min(1, (t - t0) / 900);
            setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
            if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [to]);
    return v;
};

type TRow = { id: string; name: string; a: TStreak; s: TSeries };

const Banner = ({ row, onProof }: { row: TRow; onProof: () => void }) => {
    const v = useCountUp(row.a.top.len);
    return (
        <div className='dp__banner'>
            <span>Highest streak today</span>
            <strong>{v}<small> in a row</small></strong>
            <em className={row.a.top.parity}>{row.a.top.parity.toUpperCase()}</em>
            <p>{row.name} · started {hhmm(row.a.top.at)}</p>
            <button type='button' onClick={onProof}>Show proof</button>
        </div>
    );
};

/** The real ticks of a streak, in order, with the E/O pattern, plus the tick before and after that bound it. */
const Proof = ({ row, parity }: { row: TRow; parity: TParity }) => {
    const [copied, setCopied] = useState(false);
    const run = row.a[parity];
    const { s } = row;
    if (!run.len) return <p className='dp__muted'>No {parity} streak today.</p>;
    const from = Math.max(0, run.idx - 1);
    const to = Math.min(s.digits.length - 1, run.idx + run.len);
    const ticks = [];
    for (let i = from; i <= to; i++) {
        const price = s.prices[i].toFixed(s.pip);
        ticks.push({ i, price, digit: s.digits[i], time: s.times[i], role: i < run.idx ? 'before' : i >= run.idx + run.len ? 'after' : 'run' });
    }
    const inRun = ticks.filter(t => t.role === 'run');
    const letter = (d: number) => (d % 2 === 0 ? 'E' : 'O');
    const text = [
        `Digit Pulse proof: ${row.name}, longest ${parity} streak = ${run.len} ticks`,
        `Date (GMT): ${new Date(run.at * 1000).toISOString().slice(0, 10)}`,
        ...ticks.map(t => `${hms(t.time)}  ${t.price}  digit ${t.digit}  ${letter(t.digit)}${t.role === 'run' ? '' : `  (${t.role}: ends the streak)`}`),
        `Pattern: ${inRun.map(t => letter(t.digit)).join(' ')}`,
    ].join('\n');
    const copy = () => navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
    return (
        <div className='dp__proof'>
            <p className='dp__proofhead'>
                <b>{row.name}</b>: {run.len} {parity} ticks in a row, {hms(run.at)} to {hms(inRun[inRun.length - 1].time)}
                <button type='button' onClick={copy}>{copied ? 'Copied' : 'Copy proof'}</button>
            </p>
            <div className='dp__ticks'>
                {ticks.map((t, k) => (
                    <div key={t.i} className={`dp__tick ${t.role} ${t.digit % 2 ? 'odd' : 'even'}`} style={{ animationDelay: `${Math.min(k, 40) * 35}ms` }} title={`${hms(t.time)} · ${t.role === 'run' ? '' : `${t.role} the streak`}`}>
                        <span>{t.price.slice(0, -1)}<b>{t.price.slice(-1)}</b></span>
                        <small>{letter(t.digit)}</small>
                    </div>
                ))}
            </div>
            <p className='dp__pattern'>{inRun.map(t => letter(t.digit)).join(' ')}</p>
            <p className='dp__muted'>Prices are the real ticks in time order. The last digit (highlighted) decides E or O. The faded ticks are the opposite-type tick just before and after, which show where the streak started and ended.</p>
        </div>
    );
};

const DigitPulse = () => {
    const [stage, setStage] = useState<'idle' | 'scanning' | 'done'>('idle');
    const [pct, setPct] = useState(0);
    const [rows, setRows] = useState<TRow[]>([]);
    const [skipped, setSkipped] = useState<string[]>([]);
    const [err, setErr] = useState('');
    const [open, setOpen] = useState('');
    const [par, setPar] = useState<TParity>('even');
    const [at, setAt] = useState('');

    const rain = useMemo(
        () => Array.from({ length: 30 }, (_, i) => ({ d: Math.floor(Math.random() * 10), left: (i * 3.3 + Math.random() * 2) % 100, dur: 7 + Math.random() * 9, delay: -Math.random() * 14, size: 1.4 + Math.random() * 1.8 })),
        []
    );

    const scan = async () => {
        setStage('scanning');
        setPct(0);
        setErr('');
        setOpen('');
        try {
            const { data, skipped: sk } = await fetchToday(setPct);
            const list: TRow[] = MARKETS.filter(m => data[m.id]).map(m => ({ id: m.id, name: m.name, a: analyse(data[m.id]), s: data[m.id] }));
            list.sort((x, y) => y.a.top.len - x.a.top.len);
            setRows(list);
            setSkipped(sk);
            setAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
            setStage('done');
        } catch (e) {
            setErr((e as Error).message);
            setStage('idle');
        }
    };

    const show = (r: TRow) => {
        setPar(r.a.top.parity);
        setOpen(r.id);
        setTimeout(() => document.getElementById(`dp-detail-${r.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    };

    return (
        <div className='dp'>
            <section className={`dp__hero ${stage === 'done' ? 'is-slim' : ''}`}>
                <div className='dp__rain' aria-hidden='true'>
                    {rain.map((r, i) => (
                        <span key={i} className={r.d % 2 ? 'odd' : 'even'} style={{ left: `${r.left}%`, fontSize: `${r.size}rem`, animationDuration: `${r.dur}s`, animationDelay: `${r.delay}s` }}>{r.d}</span>
                    ))}
                </div>
                <div className={`dp__orb ${stage === 'scanning' ? 'is-busy' : ''}`}>
                    <i /><i /><i />
                    <div className='dp__bars'>{[0, 1, 2, 3, 4].map(k => <b key={k} style={{ animationDelay: `${k * 0.12}s` }} />)}</div>
                </div>
                <h2>Digit Pulse</h2>
                <p>Longest even and odd runs today, across every volatility market, with the real ticks as proof.</p>
                {stage === 'scanning' ? (
                    <div className='dp__progress'><div style={{ width: `${pct}%` }} /><span>Reading today&apos;s ticks… {pct}%</span></div>
                ) : (
                    <button className='dp__go' onClick={scan}>{stage === 'done' ? 'Scan again' : 'Start scan'}</button>
                )}
                {err && <p className='dp__err'>{err}</p>}
                {stage === 'done' && <small className='dp__meta'>Day runs from 00:00 GMT ({hhmm(dayStartEpoch())} your time). Updated {at}.</small>}
            </section>

            {stage === 'done' && rows.length > 0 && (
                <>
                    <Banner row={rows[0]} onProof={() => show(rows[0])} />
                    <div className='dp__scroll'>
                        <table className='dp__table'>
                            <thead>
                                <tr><th>#</th><th>Market</th><th>Ticks today</th><th>Longest even</th><th>Longest odd</th><th>Highest</th><th>When</th><th>Right now</th></tr>
                            </thead>
                            <tbody>
                                {rows.map((r, i) => (
                                    <Fragment key={r.id}>
                                        <tr className='dp__row' style={{ animationDelay: `${i * 60}ms` }} onClick={() => (open === r.id ? setOpen('') : show(r))}>
                                            <td>{i + 1}</td>
                                            <td>{r.name}</td>
                                            <td>{r.a.n.toLocaleString()}</td>
                                            <td className={r.a.top.parity === 'even' ? 'is-top' : ''}>{r.a.even.len}</td>
                                            <td className={r.a.top.parity === 'odd' ? 'is-top' : ''}>{r.a.odd.len}</td>
                                            <td><b className={`dp__chip ${r.a.top.parity}`}>{r.a.top.len} {r.a.top.parity}</b></td>
                                            <td>{hhmm(r.a.top.at)}</td>
                                            <td>{r.a.now.len} {r.a.now.parity}</td>
                                        </tr>
                                        {open === r.id && (
                                            <tr className='dp__detail' id={`dp-detail-${r.id}`}>
                                                <td colSpan={8}>
                                                    <div className='dp__tabs'>
                                                        {(['even', 'odd'] as TParity[]).map(p => (
                                                            <button key={p} type='button' className={`${p} ${par === p ? 'is-on' : ''}`} onClick={() => setPar(p)}>Longest {p} ({r.a[p].len})</button>
                                                        ))}
                                                    </div>
                                                    <Proof row={r} parity={par} />
                                                    <table>
                                                        <thead><tr><th>Streak length</th><th>Times it happened today</th><th>Expected by chance</th></tr></thead>
                                                        <tbody>
                                                            {LENGTHS.map(L => (
                                                                <tr key={L}><td>{L} or more</td><td>{atLeast(r.a.runs, L).toLocaleString()}</td><td>{expected(r.a.n, L).toFixed(expected(r.a.n, L) < 10 ? 1 : 0)}</td></tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </td>
                                            </tr>
                                        )}
                                    </Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className='dp__foot'>Click a market to see the proof. Expected = ticks ÷ 2^length if the digits were purely random.{skipped.length ? ` Skipped (no data): ${skipped.join(', ')}.` : ''}</p>
                </>
            )}
        </div>
    );
};

export default DigitPulse;

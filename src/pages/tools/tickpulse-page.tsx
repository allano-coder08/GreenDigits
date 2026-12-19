import { useEffect, useRef, useState } from 'react';
import { MARKETS, marketName } from '@/components/tickpulse/markets';
import { Feed } from '@/components/tickpulse/feed';
import Shell from './ui';

const TickPulsePage = () => {
    const [sym, setSym] = useState('1HZ100V');
    const [win, setWin] = useState(100);
    const [status, setStatus] = useState('');
    const [, force] = useState(0);
    const feed = useRef<Feed | null>(null);
    const symRef = useRef(sym);
    symRef.current = sym;
    const start = () => {
        feed.current?.stop();
        const f = new Feed(
            s => s === symRef.current && force(n => n + 1),
            setStatus
        );
        feed.current = f;
        f.start();
    };
    useEffect(() => () => feed.current?.stop(), []);
    const d = (feed.current?.buffers[sym] ?? []).slice(-win);
    const counts = Array.from({ length: 10 }, (_, i) => d.filter(x => x === i).length);
    const pct = (n: number) => (d.length ? (n / d.length) * 100 : 0);
    const even = pct(d.filter(x => x % 2 === 0).length);
    const over4 = pct(d.filter(x => x > 4).length);
    const max = Math.max(...counts, 1);
    return (
        <Shell title='TickPulse' sub='Live last-digit view for one market. The TickPulse auto-trader opens as a floating panel on this tab.'>
            <div className='gdt__bar'>
                <select value={sym} onChange={e => setSym(e.target.value)}>
                    {MARKETS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <select value={win} onChange={e => setWin(Number(e.target.value))}>
                    {[25, 50, 100, 500].map(n => <option key={n} value={n}>Last {n} ticks</option>)}
                </select>
                {status === 'live' ? (
                    <button className='gdt__btn gdt__btn--ghost' onClick={() => { feed.current?.stop(); setStatus(''); }}>Stop live view</button>
                ) : (
                    <button className='gdt__btn' onClick={start}>{status === 'connecting' ? 'Connecting…' : 'Start live view'}</button>
                )}
                {status === 'error' && <span className='gdt__err'>Connection lost. Start again.</span>}
            </div>
            <h3 className='gdt__sub'>{marketName(sym)}</h3>
            <div className='gdt__digits'>
                {counts.map((n, i) => (
                    <div key={i} className={n === max && d.length ? 'is-max' : ''}>
                        <b style={{ height: `${(n / max) * 100}%` }} />
                        <span>{i}</span>
                        <small>{pct(n).toFixed(0)}%</small>
                    </div>
                ))}
            </div>
            <div className='gdt__stats'>
                <div><span>Even</span><strong>{even.toFixed(0)}%</strong></div>
                <div><span>Odd</span><strong>{(d.length ? 100 - even : 0).toFixed(0)}%</strong></div>
                <div><span>Over 4</span><strong>{over4.toFixed(0)}%</strong></div>
                <div><span>Under 5</span><strong>{(d.length ? 100 - over4 : 0).toFixed(0)}%</strong></div>
            </div>
            <div className='gdt__chips'>{d.slice(-24).reverse().map((x, i) => <span key={i}>{x}</span>)}</div>
        </Shell>
    );
};

export default TickPulsePage;

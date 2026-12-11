import { useMemo, useState } from 'react';
import DigitCircle, { rankDigits } from './digit-circle';
import { ANALYSIS_MARKETS, DEFAULT_MARKET } from './markets';
import { digitStats, useDigitFeed } from './use-digit-feed';

const clampTicks = (text: string, fallback: number) => {
    const n = Math.floor(Number(text));
    if (!Number.isFinite(n) || n < 1) return fallback;
    return Math.min(5000, Math.max(10, n));
};

const NormalTool = () => {
    const [symbol, setSymbol] = useState(DEFAULT_MARKET);
    const [ticks_text, setTicksText] = useState('1000');
    const { ticks, pip, status } = useDigitFeed(symbol);

    const count = clampTicks(ticks_text, 1000);
    const stats = digitStats(ticks, count);
    const ranks = useMemo(() => rankDigits(stats.pct, stats.total), [stats.pct, stats.total]);
    const last = ticks[ticks.length - 1];
    const sorted = [...stats.pct].sort((a, b) => b - a);

    return (
        <div className='gd-an gd-an--dark'>
            <header className='gd-an__bar'>
                <h2>Analysis Tool (Last {count} Ticks)</h2>
                <label className='gd-an__ticks'>
                    <span>TICKS</span>
                    <input
                        type='number'
                        min={10}
                        max={5000}
                        value={ticks_text}
                        onChange={e => setTicksText(e.target.value)}
                        aria-label='Number of ticks'
                    />
                </label>
            </header>

            <div className='gd-an__top'>
                <div className='gd-an__price'>
                    <strong>{last ? last.q.toFixed(pip) : '--'}</strong>
                    <span>CURRENT PRICE</span>
                </div>
                <label className='gd-an__market'>
                    <select value={symbol} onChange={e => setSymbol(e.target.value)} aria-label='Market'>
                        {ANALYSIS_MARKETS.map(m => (
                            <option key={m.symbol} value={m.symbol}>
                                {m.name}
                            </option>
                        ))}
                    </select>
                    <span>MARKET</span>
                </label>
            </div>

            {status === 'demo' && <p className='gd-an__demo'>Demo data: the live feed is not reachable right now.</p>}

            <section className='gd-an__panel'>
                <h3>DIGIT DISTRIBUTION</h3>
                <div className='gd-an__tray'>
                    {stats.pct.map((p, d) => (
                        <DigitCircle key={d} digit={d} pct={p} rank={ranks[d]} is_current={last?.digit === d} />
                    ))}
                </div>
                <div className='gd-an__chips'>
                    <div>
                        <small>HIGHEST</small>
                        <strong>{sorted[0].toFixed(2)}%</strong>
                    </div>
                    <div>
                        <small>2ND</small>
                        <strong className='is-blue'>{sorted[1].toFixed(2)}%</strong>
                    </div>
                    <div>
                        <small>LOWEST</small>
                        <strong className='is-red'>{sorted[9].toFixed(2)}%</strong>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default NormalTool;

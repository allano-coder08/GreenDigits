import { useMemo, useState } from 'react';
import classNames from 'classnames';
import DigitCircle, { rankDigits } from './digit-circle';
import { ANALYSIS_MARKETS, DEFAULT_MARKET } from './markets';
import { digitStats, useDigitFeed } from './use-digit-feed';

type TKind = 'evenodd' | 'risefall';

const KINDS: Record<TKind, { label: string; a: { key: string; name: string }; b: { key: string; name: string } }> = {
    evenodd: { label: 'Even/Odd', a: { key: 'E', name: 'Even' }, b: { key: 'O', name: 'Odd' } },
    risefall: { label: 'Rise/Fall', a: { key: 'R', name: 'Rise' }, b: { key: 'F', name: 'Fall' } },
};

const SEQUENCE_LENGTH = 20;

const clampTicks = (text: string, fallback: number) => {
    const n = Math.floor(Number(text));
    if (!Number.isFinite(n) || n < 1) return fallback;
    return Math.min(5000, Math.max(10, n));
};

const DCirclesTool = () => {
    const [symbol, setSymbol] = useState(DEFAULT_MARKET);
    const [kind, setKind] = useState<TKind>('evenodd');
    const [ticks_text, setTicksText] = useState('120');
    const { ticks, pip, status } = useDigitFeed(symbol);

    const count = clampTicks(ticks_text, 120);
    const stats = digitStats(ticks, count);
    const ranks = useMemo(() => rankDigits(stats.pct, stats.total), [stats.pct, stats.total]);
    const last = ticks[ticks.length - 1];
    const cfg = KINDS[kind];

    // true = first outcome (Even / Rise), false = second (Odd / Fall). Flat ticks are skipped for Rise/Fall.
    const outcomes = useMemo(() => {
        const win = stats.win;
        if (kind === 'evenodd') return win.map(t => t.digit % 2 === 0);
        const out: boolean[] = [];
        for (let i = 1; i < win.length; i += 1) {
            if (win[i].q !== win[i - 1].q) out.push(win[i].q > win[i - 1].q);
        }
        return out;
    }, [stats.win, kind]);

    const a_count = outcomes.filter(Boolean).length;
    const a_pct = outcomes.length ? (a_count / outcomes.length) * 100 : 0;
    const b_pct = outcomes.length ? 100 - a_pct : 0;
    const sequence = outcomes.slice(-SEQUENCE_LENGTH);

    return (
        <div className='gd-an gd-an--light'>
            <div className='gd-an__selects'>
                <select value={symbol} onChange={e => setSymbol(e.target.value)} aria-label='Market'>
                    {ANALYSIS_MARKETS.map(m => (
                        <option key={m.symbol} value={m.symbol}>
                            {m.name}
                        </option>
                    ))}
                </select>
                <select value={kind} onChange={e => setKind(e.target.value as TKind)} aria-label='Analysis type'>
                    {(Object.keys(KINDS) as TKind[]).map(k => (
                        <option key={k} value={k}>
                            {KINDS[k].label}
                        </option>
                    ))}
                </select>
            </div>

            <label className='gd-an__count'>
                <span>Number of Ticks to Analyze</span>
                <input
                    type='number'
                    min={10}
                    max={5000}
                    value={ticks_text}
                    onChange={e => setTicksText(e.target.value)}
                />
            </label>

            <div className='gd-an__price gd-an__price--flat'>
                <strong>{last ? last.q.toFixed(pip) : '--'}</strong>
            </div>

            {status === 'demo' && <p className='gd-an__demo'>Demo data: the live feed is not reachable right now.</p>}

            <div className='gd-an__tray gd-an__tray--plain'>
                {stats.pct.map((p, d) => (
                    <DigitCircle key={d} digit={d} pct={p} rank={ranks[d]} is_current={last?.digit === d} />
                ))}
            </div>

            <div className='gd-an__seq'>
                {sequence.map((is_a, i) => (
                    <span key={i} className={classNames('gd-an__bubble', is_a ? 'is-a' : 'is-b')}>
                        {is_a ? cfg.a.key : cfg.b.key}
                    </span>
                ))}
            </div>

            <div className='gd-an__bars'>
                <div className='gd-an__bar-row'>
                    <span>{cfg.a.name}</span>
                    <div>
                        <i className='is-a' style={{ width: `${a_pct}%` }}>
                            {a_pct.toFixed(1)}%
                        </i>
                    </div>
                </div>
                <div className='gd-an__bar-row'>
                    <span>{cfg.b.name}</span>
                    <div>
                        <i className='is-b' style={{ width: `${b_pct}%` }}>
                            {b_pct.toFixed(1)}%
                        </i>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DCirclesTool;

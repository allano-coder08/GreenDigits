import { TTick } from '@/components/market-feed';

/** Turns ticks into SVG path data inside a width x height box. */
export const buildPath = (ticks: TTick[], width: number, height: number, pad = 8) => {
    if (ticks.length < 2) return { line: '', area: '', min: 0, max: 0, last: null as null | { x: number; y: number } };
    const prices = ticks.map(t => t.p);
    let min = Math.min(...prices);
    let max = Math.max(...prices);
    if (max === min) {
        max += 1;
        min -= 1;
    }
    const span = max - min;
    const pts = ticks.map((t, i) => ({
        x: (i / (ticks.length - 1)) * width,
        y: pad + (1 - (t.p - min) / span) * (height - pad * 2),
    }));
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area = `${line} L${width} ${height} L0 ${height} Z`;
    return { line, area, min, max, last: pts[pts.length - 1] };
};

/** Downsamples to at most `n` points so large windows stay cheap to draw. */
export const downsample = (ticks: TTick[], n: number) => {
    if (ticks.length <= n) return ticks;
    const step = ticks.length / n;
    const out: TTick[] = [];
    for (let i = 0; i < n; i += 1) out.push(ticks[Math.floor(i * step)]);
    out.push(ticks[ticks.length - 1]);
    return out;
};

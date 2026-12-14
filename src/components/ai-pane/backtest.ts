import { coldZ, entryReady, TPick } from './digit-stats';

// span = how many of the latest ticks to replay (100 = quick, 1000 = full).
// lookback = how many ticks the rule looks at before each simulated trade.
export function backtest(p: TPick, span = 1000) {
    const lookback = span <= 100 ? 50 : 100;
    const h = p.history.slice(-span);
    let fires = 0;
    let wins = 0;
    for (let i = lookback; i < h.length; i++) {
        const win = h.slice(i - lookback, i);
        if (coldZ(win, p.losing) >= 1 && entryReady(p.kind, p.losing, p.digit, win)) {
            fires++;
            if (!p.losing.includes(h[i])) wins++;

        }
    }
    const rate = fires ? wins / fires : 0;
    const z = fires ? (rate - p.base) / Math.sqrt((p.base * (1 - p.base)) / fires) : 0;
    return { fires, wins, rate, z, span };
}

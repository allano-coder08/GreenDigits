import { MARKETS } from '@/components/tickpulse/markets';
import { dayStartEpoch, TSeries } from './streak-math';

const URL = 'wss://api.derivws.com/trading/v1/options/ws/public';
const COUNT = 5000;
const PARALLEL = 4;

type TState = { end: number | 'latest'; chunks: TSeries[]; oldest: number; done: boolean; failed: boolean };

/** Downloads today's ticks (since 00:00 GMT) for every market, newest first, in pages of 5000. */
export const fetchToday = (onProgress: (pct: number) => void) =>
    new Promise<{ data: Record<string, TSeries>; skipped: string[] }>((resolve, reject) => {
        const start = dayStartEpoch();
        const now = Math.floor(Date.now() / 1000);
        const ws = new WebSocket(URL);
        const st: Record<string, TState> = {};
        MARKETS.forEach(m => (st[m.id] = { end: 'latest', chunks: [], oldest: now, done: false, failed: false }));
        const queue = MARKETS.map(m => m.id);
        const inflight = new Map<number, string>();
        let reqId = 0;
        let settled = false;

        const finish = (err?: Error) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            ws.close();
            if (err) {
                reject(err);
                return;
            }
            const data: Record<string, TSeries> = {};
            const skipped: string[] = [];
            MARKETS.forEach(m => {
                const s = st[m.id];
                if (s.failed || !s.chunks.length) {
                    skipped.push(m.name);
                    return;
                }
                const digits: number[] = [];
                const times: number[] = [];
                const prices: number[] = [];
                s.chunks.forEach(c => c.times.forEach((t, i) => t >= start && (times.push(t), digits.push(c.digits[i]), prices.push(c.prices[i]))));
                data[m.id] = { digits, times, prices, pip: s.chunks[0].pip };
            });
            resolve({ data, skipped });
        };
        const timer = setTimeout(() => finish(new Error('Scan timed out. Check your connection and try again.')), 240000);

        const progress = () => {
            const span = Math.max(1, now - start);
            const pct = MARKETS.reduce((s, m) => s + (st[m.id].done ? 1 : Math.min(1, (now - st[m.id].oldest) / span)), 0) / MARKETS.length;
            onProgress(Math.round(pct * 100));
        };
        const pump = () => {
            while (inflight.size < PARALLEL && queue.length) {
                const sym = queue.shift() as string;
                const id = ++reqId;
                inflight.set(id, sym);
                ws.send(JSON.stringify({ ticks_history: sym, end: st[sym].end, count: COUNT, style: 'ticks', req_id: id }));
            }
            if (MARKETS.every(m => st[m.id].done)) finish();
        };

        ws.onopen = pump;
        ws.onerror = () => finish(new Error('Connection failed.'));
        ws.onmessage = e => {
            const msg = JSON.parse(e.data);
            const sym = inflight.get(msg.req_id);
            if (!sym) return;
            inflight.delete(msg.req_id);
            const s = st[sym];
            if (msg.error) {
                if (msg.error.code === 'RateLimit') {
                    queue.push(sym);
                    setTimeout(pump, 1500);
                    return;
                }
                s.failed = true;
                s.done = true;
            } else {
                const prices: number[] = msg.history?.prices ?? [];
                const times: number[] = msg.history?.times ?? [];
                const pip = msg.pip_size ?? 2;
                if (prices.length) {
                    s.chunks.unshift({ digits: prices.map(p => Number(Number(p).toFixed(pip).slice(-1))), times, prices: prices.map(Number), pip });
                    s.oldest = times[0];
                }
                if (prices.length >= COUNT && times[0] > start) {
                    s.end = times[0] - 1;
                    queue.push(sym);
                } else {
                    s.done = true;
                }
            }
            progress();
            pump();
        };
    });

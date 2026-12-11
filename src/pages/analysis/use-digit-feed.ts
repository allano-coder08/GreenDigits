import { useEffect, useRef, useState } from 'react';
import { wsUrl } from '@/components/market-feed';
import { ANALYSIS_MARKETS } from './markets';

export type TDigitTick = { t: number; q: number; digit: number };
export type TFeedStatus = 'connecting' | 'live' | 'demo';

const MAX_TICKS = 5000;
const LIVE_TIMEOUT_MS = 9000;
const RENDER_EVERY_MS = 200;

const lastDigit = (quote: number, pip: number) => Math.abs(Math.round(quote * 10 ** pip)) % 10;

const pipFor = (symbol: string) => ANALYSIS_MARKETS.find(m => m.symbol === symbol)?.pip ?? 2;

/**
 * Streams the last ticks of one market and keeps the last digit of each quote.
 * Uses Deriv's public WebSocket; if nothing arrives it falls back to flagged demo data.
 */
export const useDigitFeed = (symbol: string) => {
    const ticks_ref = useRef<TDigitTick[]>([]);
    const pip_ref = useRef<number>(pipFor(symbol));
    const [status, setStatus] = useState<TFeedStatus>('connecting');
    const [, setVersion] = useState(0);

    useEffect(() => {
        let closed = false;
        let ws: WebSocket | null = null;
        let live_timer: ReturnType<typeof setTimeout> | null = null;
        let demo_timer: ReturnType<typeof setInterval> | null = null;
        let render_timer: ReturnType<typeof setTimeout> | null = null;
        let is_live = false;

        ticks_ref.current = [];
        pip_ref.current = pipFor(symbol);
        setStatus('connecting');

        const bump = () => {
            if (render_timer || closed) return;
            render_timer = setTimeout(() => {
                render_timer = null;
                if (!closed) setVersion(v => v + 1);
            }, RENDER_EVERY_MS);
        };

        const push = (t: number, q: number) => {
            const arr = ticks_ref.current;
            arr.push({ t, q, digit: lastDigit(q, pip_ref.current) });
            if (arr.length > MAX_TICKS) arr.splice(0, arr.length - MAX_TICKS);
        };

        const startDemo = () => {
            if (is_live || demo_timer || closed) return;
            const pip = pip_ref.current;
            const step = 10 ** -pip * 40;
            let q = 1000 + Math.random() * 4000;
            const now = Math.floor(Date.now() / 1000);
            ticks_ref.current = [];
            for (let i = 1000; i > 0; i -= 1) {
                q = Math.max(1, q + (Math.random() - 0.5) * step);
                push(now - i, Number(q.toFixed(pip)));
            }
            setStatus('demo');
            demo_timer = setInterval(() => {
                q = Math.max(1, q + (Math.random() - 0.5) * step);
                push(Math.floor(Date.now() / 1000), Number(q.toFixed(pip)));
                bump();
            }, 1000);
            bump();
        };

        const goLive = () => {
            if (is_live) return;
            is_live = true;
            if (live_timer) clearTimeout(live_timer);
            if (demo_timer) clearInterval(demo_timer);
            demo_timer = null;
            setStatus('live');
        };

        try {
            ws = new WebSocket(wsUrl());
        } catch {
            startDemo();
        }

        if (ws) {
            ws.onopen = () => {
                ws?.send(
                    JSON.stringify({
                        ticks_history: symbol,
                        adjust_start_time: 1,
                        count: MAX_TICKS,
                        end: 'latest',
                        start: 1,
                        style: 'ticks',
                        subscribe: 1,
                    })
                );
            };
            ws.onmessage = ev => {
                let msg: any; // eslint-disable-line @typescript-eslint/no-explicit-any
                try {
                    msg = JSON.parse(ev.data);
                } catch {
                    return;
                }
                if (msg.error) return;
                if (msg.msg_type === 'history' && msg.history) {
                    const { prices = [], times = [] } = msg.history;
                    if (!prices.length) return;
                    if (typeof msg.pip_size === 'number') pip_ref.current = msg.pip_size;
                    goLive();
                    ticks_ref.current = [];
                    prices.forEach((p: number, i: number) => push(times[i], Number(p)));
                    bump();
                } else if (msg.msg_type === 'tick' && msg.tick && msg.tick.symbol === symbol) {
                    if (typeof msg.tick.pip_size === 'number') pip_ref.current = msg.tick.pip_size;
                    goLive();
                    push(msg.tick.epoch, Number(msg.tick.quote));
                    bump();
                }
            };
            ws.onerror = () => startDemo();
            ws.onclose = () => {
                if (!is_live) startDemo();
            };
            live_timer = setTimeout(() => {
                if (!is_live) {
                    try {
                        ws?.close();
                    } catch {
                        /* ignore */
                    }
                    startDemo();
                }
            }, LIVE_TIMEOUT_MS);
        }

        return () => {
            closed = true;
            if (live_timer) clearTimeout(live_timer);
            if (demo_timer) clearInterval(demo_timer);
            if (render_timer) clearTimeout(render_timer);
            try {
                ws?.close();
            } catch {
                /* ignore */
            }
        };
    }, [symbol]);

    return { ticks: ticks_ref.current, pip: pip_ref.current, status };
};

/** Percentage of each last digit (0-9) among the last `count` ticks. */
export const digitStats = (ticks: TDigitTick[], count: number) => {
    const win = ticks.slice(-count);
    const counts = Array<number>(10).fill(0);
    win.forEach(t => {
        counts[t.digit] += 1;
    });
    const total = win.length || 1;
    const pct = counts.map(c => (c / total) * 100);
    return { win, counts, pct, total: win.length };
};

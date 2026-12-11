import { useSyncExternalStore } from 'react';
import brandConfig from '@/../brand.config.json';

/**
 * Shared market data for the home page, the ticker and the AI scanner.
 *
 * It tries Deriv's public WebSocket first. If no tick arrives (blocked network, endpoint change, ...)
 * it falls back to a clearly flagged demo feed (status === 'demo') so the UI never looks dead,
 * and retries the live connection in the background.
 */

export type TTick = { t: number; p: number };
export type TStatus = 'connecting' | 'live' | 'demo';

export const MARKETS: { symbol: string; short: string; name: string; base: number; vol: number }[] = [
    { symbol: 'R_10', short: 'VOL 10', name: 'Volatility 10', base: 6120.4, vol: 0.0004 },
    { symbol: '1HZ10V', short: 'VOL 10 (1S)', name: 'Volatility 10 (1s)', base: 9793.66, vol: 0.0004 },
    { symbol: 'R_25', short: 'VOL 25', name: 'Volatility 25', base: 3059.1, vol: 0.0007 },
    { symbol: 'R_50', short: 'VOL 50', name: 'Volatility 50', base: 81.26, vol: 0.001 },
    { symbol: 'R_75', short: 'VOL 75', name: 'Volatility 75', base: 42971.3, vol: 0.0014 },
    { symbol: 'R_100', short: 'VOL 100', name: 'Volatility 100', base: 501.47, vol: 0.0018 },
    { symbol: '1HZ100V', short: 'VOL 100 (1S)', name: 'Volatility 100 (1s)', base: 2381.16, vol: 0.0018 },
    { symbol: 'RDBULL', short: 'BULL MARKET', name: 'Bull Market Index', base: 966.05, vol: 0.0009 },
    { symbol: 'RDBEAR', short: 'BEAR MARKET', name: 'Bear Market Index', base: 994.02, vol: 0.0009 },
    { symbol: 'BOOM1000', short: 'BOOM 1000', name: 'Boom 1000 Index', base: 9124.5, vol: 0.0009 },
    { symbol: 'CRASH1000', short: 'CRASH 1000', name: 'Crash 1000 Index', base: 8731.2, vol: 0.0009 },
    { symbol: 'stpRNG', short: 'STEP INDEX', name: 'Step Index', base: 8420.6, vol: 0.0002 },
];

export const TIMEFRAMES = [
    { id: '1M', seconds: 60 },
    { id: '5M', seconds: 300 },
    { id: '15M', seconds: 900 },
    { id: '1H', seconds: 3600 },
] as const;

const MAX_POINTS = 2400;
const LIVE_TIMEOUT_MS = 9000;
const RETRY_LIVE_MS = 90_000;

type TSeries = { ticks: TTick[]; open: number | null };

const state: {
    status: TStatus;
    series: Record<string, TSeries>;
    focus: string;
    tf: (typeof TIMEFRAMES)[number]['id'];
    version: number;
} = {
    status: 'connecting',
    series: {},
    focus: 'R_100',
    tf: '5M',
    version: 0,
};

const listeners = new Set<() => void>();
let ws: WebSocket | null = null;
let started = false;
let demo_timer: ReturnType<typeof setInterval> | null = null;
let live_timer: ReturnType<typeof setTimeout> | null = null;
let retry_timer: ReturnType<typeof setTimeout> | null = null;
let notify_scheduled = false;

const notify = () => {
    if (notify_scheduled) return;
    notify_scheduled = true;
    setTimeout(() => {
        notify_scheduled = false;
        state.version += 1;
        listeners.forEach(l => l());
    }, 250);
};

const getSeries = (symbol: string): TSeries => {
    if (!state.series[symbol]) state.series[symbol] = { ticks: [], open: null };
    return state.series[symbol];
};

const pushTick = (symbol: string, t: number, p: number) => {
    const s = getSeries(symbol);
    const last = s.ticks[s.ticks.length - 1];
    if (last && t < last.t) return;
    if (s.open === null) s.open = p;
    s.ticks.push({ t, p });
    if (s.ticks.length > MAX_POINTS) s.ticks.splice(0, s.ticks.length - MAX_POINTS);
};

const tfSeconds = () => TIMEFRAMES.find(x => x.id === state.tf)?.seconds ?? 300;

// ---------------------------------------------------------------- demo feed
const seedDemo = () => {
    const now = Math.floor(Date.now() / 1000);
    MARKETS.forEach(m => {
        const s = getSeries(m.symbol);
        if (s.ticks.length > 20) return;
        s.ticks = [];
        let p = m.base * (1 + (Math.random() - 0.5) * 0.01);
        const n = 900;
        for (let i = n; i > 0; i -= 1) {
            p *= 1 + (Math.random() - 0.5) * 2 * m.vol * 1.6;
            s.ticks.push({ t: now - i * 2, p });
        }
        s.open = s.ticks[0].p;
    });
};

const startDemo = () => {
    if (demo_timer) return;
    seedDemo();
    state.status = 'demo';
    demo_timer = setInterval(() => {
        const now = Math.floor(Date.now() / 1000);
        MARKETS.forEach(m => {
            const s = getSeries(m.symbol);
            const last = s.ticks[s.ticks.length - 1]?.p ?? m.base;
            // slight drift that flips direction now and then, so charts visibly swing green <-> red
            const drift = Math.sin(now / 37 + m.base) * m.vol * 0.35;
            pushTick(m.symbol, now, last * (1 + drift + (Math.random() - 0.5) * 2 * m.vol * 1.6));
        });
        notify();
    }, 1500);
    notify();
};

const stopDemo = () => {
    if (demo_timer) clearInterval(demo_timer);
    demo_timer = null;
};

// ---------------------------------------------------------------- live feed
export const wsUrl = () => {
    const env = process.env.NEXT_PUBLIC_DERIV_ENV;
    const base =
        env && String(env).toLowerCase().includes('stag')
            ? brandConfig.platform.derivws.url.staging
            : brandConfig.platform.derivws.url.production;
    return `${base}options/ws/public`;
};

const send = (payload: Record<string, unknown>) => {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
};

const requestFocusHistory = () => {
    send({
        ticks_history: state.focus,
        adjust_start_time: 1,
        count: Math.min(MAX_POINTS, Math.max(60, Math.round(tfSeconds() / 2))),
        end: 'latest',
        start: 1,
        style: 'ticks',
        req_id: 9001,
    });
};

const goLive = () => {
    if (state.status !== 'live') {
        stopDemo();
        // drop demo data so live numbers start clean
        MARKETS.forEach(m => {
            state.series[m.symbol] = { ticks: [], open: null };
        });
        state.status = 'live';
        notify();
    }
};

const connectLive = () => {
    try {
        ws = new WebSocket(wsUrl());
    } catch {
        startDemo();
        return;
    }
    if (live_timer) clearTimeout(live_timer);
    live_timer = setTimeout(() => {
        if (state.status !== 'live') {
            try {
                ws?.close();
            } catch {
                /* ignore */
            }
            startDemo();
        }
    }, LIVE_TIMEOUT_MS);

    ws.onopen = () => {
        MARKETS.forEach((m, i) => {
            send({
                ticks_history: m.symbol,
                adjust_start_time: 1,
                count: 150,
                end: 'latest',
                start: 1,
                style: 'ticks',
                subscribe: 1,
                req_id: 100 + i,
            });
        });
    };

    ws.onmessage = ev => {
        let msg: any;
        try {
            msg = JSON.parse(ev.data);
        } catch {
            return;
        }
        if (msg.error) return;
        if (msg.msg_type === 'tick' && msg.tick) {
            goLive();
            pushTick(msg.tick.symbol, msg.tick.epoch, Number(msg.tick.quote));
            notify();
        } else if (msg.msg_type === 'history' && msg.history) {
            const symbol: string = msg.echo_req?.ticks_history;
            const { prices = [], times = [] } = msg.history;
            if (!symbol || !prices.length) return;
            goLive();
            const s = getSeries(symbol);
            const incoming: TTick[] = prices.map((p: number, i: number) => ({ t: times[i], p: Number(p) }));
            if (msg.req_id === 9001 || s.ticks.length === 0) {
                s.ticks = incoming;
                s.open = incoming[0]?.p ?? null;
            }
            notify();
        }
    };

    const fail = () => {
        if (state.status !== 'live') startDemo();
        if (retry_timer) clearTimeout(retry_timer);
        retry_timer = setTimeout(() => {
            if (state.status === 'demo') {
                state.status = 'connecting';
                connectLive();
            }
        }, RETRY_LIVE_MS);
    };
    ws.onerror = fail;
    ws.onclose = () => {
        if (state.status === 'live') {
            state.status = 'connecting';
            ws = null;
            setTimeout(connectLive, 3000);
        } else {
            fail();
        }
    };
};

const start = () => {
    if (started) return;
    started = true;
    connectLive();
};

// ---------------------------------------------------------------- public api
export const setFocus = (symbol: string) => {
    state.focus = symbol;
    if (state.status === 'live') requestFocusHistory();
    notify();
};

export const setTimeframe = (tf: (typeof TIMEFRAMES)[number]['id']) => {
    state.tf = tf;
    if (state.status === 'live') requestFocusHistory();
    notify();
};

const subscribe = (cb: () => void) => {
    start();
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
};
const getVersion = () => state.version;

/** Subscribes a component to feed updates (throttled to ~4/s). */
export const useMarketFeed = () => {
    useSyncExternalStore(subscribe, getVersion, getVersion);
    return {
        status: state.status,
        focus: state.focus,
        tf: state.tf,
        seconds: tfSeconds(),
        series: state.series,
    };
};

// ---------------------------------------------------------------- helpers
export const lastPrice = (s?: TSeries) => (s && s.ticks.length ? s.ticks[s.ticks.length - 1].p : null);

export const windowTicks = (s: TSeries | undefined, seconds: number): TTick[] => {
    if (!s || !s.ticks.length) return [];
    const end = s.ticks[s.ticks.length - 1].t;
    const from = end - seconds;
    const out = s.ticks.filter(x => x.t >= from);
    return out.length > 1 ? out : s.ticks.slice(-2);
};

export const formatPrice = (p: number | null) => {
    if (p === null) return '--';
    if (p >= 1000) return p.toFixed(3);
    if (p >= 100) return p.toFixed(2);
    return p.toFixed(4);
};

/** Momentum scan used by the AI pane: EMA(8) vs EMA(21), RSI(14), 30-tick change. */
export type TSignal = {
    symbol: string;
    name: string;
    bias: 'Bullish' | 'Bearish' | 'Neutral';
    strength: number;
    rsi: number;
    change: number;
    price: number;
};

const ema = (values: number[], period: number) => {
    const k = 2 / (period + 1);
    return values.reduce((acc, v, i) => (i === 0 ? v : v * k + acc * (1 - k)), values[0]);
};

export const scanMarkets = (series: Record<string, TSeries>): TSignal[] => {
    const out: TSignal[] = [];
    MARKETS.forEach(m => {
        const ticks = series[m.symbol]?.ticks ?? [];
        if (ticks.length < 40) return;
        const prices = ticks.slice(-120).map(x => x.p);
        const fast = ema(prices, 8);
        const slow = ema(prices, 21);
        let gains = 0;
        let losses = 0;
        const rsi_slice = prices.slice(-15);
        for (let i = 1; i < rsi_slice.length; i += 1) {
            const d = rsi_slice[i] - rsi_slice[i - 1];
            if (d >= 0) gains += d;
            else losses -= d;
        }
        const rsi = losses === 0 ? 100 : 100 - 100 / (1 + gains / losses);
        const recent = prices.slice(-30);
        const change = ((recent[recent.length - 1] - recent[0]) / recent[0]) * 100;
        const gap = ((fast - slow) / slow) * 100;
        const trend_score = Math.max(-1, Math.min(1, gap / (m.vol * 100 * 3)));
        const rsi_score = (rsi - 50) / 50;
        const score = trend_score * 0.65 + rsi_score * 0.35;
        const bias = score > 0.18 ? 'Bullish' : score < -0.18 ? 'Bearish' : 'Neutral';
        out.push({
            symbol: m.symbol,
            name: m.name,
            bias,
            strength: Math.round(Math.min(1, Math.abs(score)) * 100),
            rsi: Math.round(rsi),
            change,
            price: prices[prices.length - 1],
        });
    });
    return out.sort((a, b) => b.strength - a.strength);
};

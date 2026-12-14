import { TQuotes } from './engine';
import { MARKETS } from './markets';

const URL = 'wss://api.derivws.com/trading/v1/options/ws/public';

export class Feed implements TQuotes {
    buffers: Record<string, number[]> = {};
    private pips: Record<string, number> = {};
    private quotes: Record<string, number> = {};
    private ws: WebSocket | null = null;
    private closed = false;
    private onTick: (symbol: string) => void;
    private onStatus: (s: 'connecting' | 'live' | 'error') => void;

    constructor(onTick: (symbol: string) => void, onStatus: (s: 'connecting' | 'live' | 'error') => void) {

        this.onTick = onTick;
        this.onStatus = onStatus;
    }

    request = (key: string, req: object) => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ ...req, passthrough: { k: key } }));
        }
    };

    get = (key: string) => this.quotes[key];

    start() {
        this.closed = false;
        this.onStatus('connecting');
        const ws = new WebSocket(URL);

        this.ws = ws;

        ws.onopen = () =>
            MARKETS.forEach(m =>
                ws.send(JSON.stringify({ ticks_history: m.id, count: 1000, end: 'latest', style: 'ticks', subscribe: 1 }))
            );

        ws.onmessage = e => {
            const msg = JSON.parse(e.data);
            if (msg.history?.prices) {
                const s = msg.echo_req?.ticks_history as string;
                const pip = msg.pip_size ?? 2;
                this.pips[s] = pip;
                this.buffers[s] = msg.history.prices.map((p: number) => Number(Number(p).toFixed(pip).slice(-1)));
                this.onStatus('live');
            } else if (msg.tick) {

                const s = msg.tick.symbol as string;
                const buf = this.buffers[s];
                if (!buf) return;
                const pip = msg.tick.pip_size ?? this.pips[s] ?? 2;
                buf.push(Number(Number(msg.tick.quote).toFixed(pip).slice(-1)));
                if (buf.length > 1000) buf.shift();
                this.onTick(s);
            } else if (msg.proposal) {
                const k = msg.echo_req?.passthrough?.k as string | undefined;
                const ask = Number(msg.proposal.ask_price);
                const payout = Number(msg.proposal.payout);
                if (k && ask > 0 && payout > ask) this.quotes[k] = payout / ask - 1;
            } else if (msg.error) {
                // A market code that Deriv does not know is simply skipped.
                console.warn('[TickPulse] request failed:', msg.echo_req?.ticks_history ?? msg.echo_req?.passthrough?.k, msg.error.message ?? msg.error);
            }

        };

        ws.onerror = () => this.onStatus('error');
        ws.onclose = () => {
            if (!this.closed) this.onStatus('error');
        };
    }

    stop() {
        this.closed = true;
        this.ws?.close();
    }
}

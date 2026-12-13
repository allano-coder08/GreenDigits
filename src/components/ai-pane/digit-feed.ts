export const MARKETS = [
    { id: 'R_10', name: 'Volatility 10 Index' },
    { id: 'R_25', name: 'Volatility 25 Index' },
    { id: 'R_50', name: 'Volatility 50 Index' },
    { id: 'R_75', name: 'Volatility 75 Index' },
    { id: 'R_100', name: 'Volatility 100 Index' },
    { id: '1HZ10V', name: 'Volatility 10 (1s) Index' },
    { id: '1HZ25V', name: 'Volatility 25 (1s) Index' },
    { id: '1HZ50V', name: 'Volatility 50 (1s) Index' },
    { id: '1HZ75V', name: 'Volatility 75 (1s) Index' },
    { id: '1HZ100V', name: 'Volatility 100 (1s) Index' },
];

export const marketName = (id: string) => MARKETS.find(m => m.id === id)?.name ?? id;

export type TDigits = Record<string, number[]>;


export function fetchDigits(appId: string, onProgress?: (done: number, total: number) => void): Promise<TDigits> {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${appId}`);
        const out: TDigits = {};
        let done = 0;

        const timer = setTimeout(() => {
            ws.close();
            reject(new Error('Scan timed out. Check your connection and try again.'));
        }, 20000);

        ws.onopen = () =>
            MARKETS.forEach((m, i) =>
                ws.send(
                    JSON.stringify({ ticks_history: m.id, count: 1000, end: 'latest', style: 'ticks', req_id: i + 1 })

                )
            );

        ws.onmessage = e => {
            const msg = JSON.parse(e.data);
            const market = MARKETS[msg.req_id - 1];
            if (!market) return;
            if (msg.history?.prices) {
                const pip = msg.pip_size ?? 2;
                out[market.id] = msg.history.prices.map((p: number) => Number(p.toFixed(pip).slice(-1)));
            }
            onProgress?.(++done, MARKETS.length);
            if (done === MARKETS.length) {
                clearTimeout(timer);
                ws.close();
                if (!Object.keys(out).length) reject(new Error('No market data received.'));

                else resolve(out);
            }
        };

        ws.onerror = () => {
            clearTimeout(timer);
            reject(new Error('Connection failed.'));
        };
    });
}
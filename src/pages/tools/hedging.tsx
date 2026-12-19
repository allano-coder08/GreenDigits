import { useEffect, useRef, useState } from 'react';
import { MARKETS } from '@/components/tickpulse/markets';
import { accountInfo, getBalance } from '@/components/tickpulse/broker';
import { buyQuote, quote, settle, TLegResult, TQuote } from './hedge-broker';
import './hedging.scss';

const TICKS = 5;
const STRATS = [
    { over: 5, under: 4 },
    { over: 6, under: 3 },
    { over: 7, under: 2 },
    { over: 3, under: 6 },
    { over: 4, under: 5 },
];
const WS = 'wss://api.derivws.com/trading/v1/options/ws/public';
const money = (v: number) => v.toFixed(2);
const signed = (v: number) => `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(2)}`;

const useLivePrice = (symbol: string) => {
    const [price, setPrice] = useState('');
    useEffect(() => {
        setPrice('');
        const ws = new WebSocket(WS);
        ws.onopen = () => ws.send(JSON.stringify({ ticks: symbol, subscribe: 1 }));
        ws.onmessage = e => {
            const m = JSON.parse(e.data);
            if (m.tick) setPrice(Number(m.tick.quote).toFixed(m.tick.pip_size ?? 2));
        };
        return () => ws.close();
    }, [symbol]);
    return price;
};

type TRun = { a?: TLegResult | string; b?: TLegResult | string };

const Hedging = () => {
    const [symbol, setSymbol] = useState('R_100');
    const [si, setSi] = useState(0);
    const [stake, setStake] = useState(1);
    const [acct, setAcct] = useState(accountInfo);
    const [currency, setCurrency] = useState('USD');
    const [qa, setQa] = useState<TQuote | null>(null);
    const [qb, setQb] = useState<TQuote | null>(null);
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [err, setErr] = useState('');
    const [last, setLast] = useState<TRun | null>(null);
    const seq = useRef(0);
    const price = useLivePrice(symbol);
    const { over, under } = STRATS[si];

    useEffect(() => {
        const tick = () => {
            const a = accountInfo();
            setAcct(p => (p.id === a.id && p.authorized === a.authorized ? p : a));
            if (a.authorized) getBalance().then(b => setCurrency(b.currency)).catch(() => undefined);
        };
        tick();
        const id = setInterval(tick, 5000);
        return () => clearInterval(id);
    }, []);

    // Live payouts for both legs (refreshed when the market, pair or stake changes).
    useEffect(() => {
        setConfirming(false);
        setQa(null);
        setQb(null);
        if (!acct.authorized || !(stake >= 0.35)) return undefined;
        const n = ++seq.current;
        const t = setTimeout(async () => {
            try {
                const [a, b] = await Promise.all([
                    quote(symbol, { type: 'DIGITOVER', barrier: over }, stake, currency, TICKS),
                    quote(symbol, { type: 'DIGITUNDER', barrier: under }, stake, currency, TICKS),
                ]);
                if (n === seq.current) {
                    setQa(a);
                    setQb(b);
                    setErr('');
                }
            } catch (e) {
                if (n === seq.current) setErr((e as Error).message);
            }
        }, 400);
        return () => clearTimeout(t);
    }, [symbol, si, stake, acct.authorized, currency, over, under]);

    const problem = !acct.authorized ? 'Log in to your Deriv account to trade.' : !(stake >= 0.35) ? 'Minimum stake is 0.35.' : '';
    const cost = stake * 2;

    const execute = async () => {
        if (problem || busy) return;
        if (!acct.demo && !confirming) {
            setConfirming(true);
            return;
        }
        setConfirming(false);
        setBusy(true);
        setErr('');
        setLast(null);
        try {
            const [a, b] = await Promise.all([
                quote(symbol, { type: 'DIGITOVER', barrier: over }, stake, currency, TICKS),
                quote(symbol, { type: 'DIGITUNDER', barrier: under }, stake, currency, TICKS),
            ]);
            // Both legs are bought at the same moment.
            const [ba, bb] = await Promise.allSettled([buyQuote(a), buyQuote(b)]);
            const fail = (r: PromiseSettledResult<number>) => (r.status === 'rejected' ? (r.reason as Error).message : '');
            if (ba.status === 'rejected' || bb.status === 'rejected') {
                setErr(`Only one leg was placed. Over ${over}: ${fail(ba) || 'placed'} · Under ${under}: ${fail(bb) || 'placed'}`);
            }
            const [ra, rb] = await Promise.all([
                ba.status === 'fulfilled' ? settle(ba.value).catch(e => (e as Error).message) : Promise.resolve(fail(ba)),
                bb.status === 'fulfilled' ? settle(bb.value).catch(e => (e as Error).message) : Promise.resolve(fail(bb)),
            ]);
            setLast({ a: ra, b: rb });
        } catch (e) {
            setErr((e as Error).message);
        } finally {
            setBusy(false);
        }
    };

    const txt = (r?: TLegResult | string) => (!r ? '-' : typeof r === 'string' ? r : `${r.won ? 'Won' : 'Lost'} ${signed(r.profit)}`);
    const netVal = last ? (typeof last.a === 'object' ? last.a.profit : 0) + (typeof last.b === 'object' ? last.b.profit : 0) : 0;
    const legs = [
        { name: `Over ${over}`, q: qa, cls: 'up' },
        { name: `Under ${under}`, q: qb, cls: 'down' },
    ];

    return (
        <div className='gdh'>
            <section className='gdh__card'>
                <header className='gdh__head'>
                    <h2>
                        <svg viewBox='0 0 24 24' width='30' height='30' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                            <path d='M13 2 4 14h7l-1 8 9-12h-7l1-8Z' />
                        </svg>
                        Hedging Tool
                    </h2>
                    <div className='gdh__price'><small>MARKET PRICE</small><b>{price || '0.00'}</b></div>
                </header>

                <div className='gdh__grid'>
                    <label>Market
                        <select value={symbol} onChange={e => setSymbol(e.target.value)}>
                            {MARKETS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                    </label>
                    <label>Strategy
                        <select value={si} onChange={e => setSi(Number(e.target.value))}>
                            {STRATS.map((s, i) => <option key={i} value={i}>Over {s.over} / Under {s.under}</option>)}
                        </select>
                    </label>
                    <label>Stake per leg ({currency})
                        <div className='gdh__stake'>
                            <input type='number' min={0.35} step={0.5} value={stake} onChange={e => setStake(Number(e.target.value))} />
                            <span className='gdh__step'>
                                <button type='button' aria-label='Decrease' onClick={() => setStake(v => Math.max(0.35, Math.round((v - 0.5) * 100) / 100))}>−</button>
                                <button type='button' aria-label='Increase' onClick={() => setStake(v => Math.round((v + 0.5) * 100) / 100)}>+</button>
                            </span>
                        </div>
                    </label>
                    <label>Auto duration
                        <div className='gdh__static'>{TICKS} ticks</div>
                    </label>
                </div>

                <div className='gdh__legs'>
                    {legs.map(l => (
                        <div key={l.name} className={`gdh__leg ${l.cls}`}>
                            <h3>{l.name}</h3>
                            <small>PAYOUT</small>
                            <strong>{l.q ? `${money(l.q.payout)} ${currency}` : `-- ${currency}`}</strong>
                            <span>{l.q ? `Profit ${money(l.q.payout - l.q.ask)} ${currency} (${(((l.q.payout - l.q.ask) / l.q.ask) * 100).toFixed(2)}%)` : acct.authorized ? 'Loading live payout...' : 'Log in to see live payouts'}</span>
                        </div>
                    ))}
                </div>

                <button type='button' className='gdh__go' disabled={busy || Boolean(problem)} onClick={execute}>
                    <svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                        <path d='M12 3 4 6v6c0 4.5 3.2 7.7 8 9 4.8-1.3 8-4.5 8-9V6l-8-3Z' />
                        <path d='m9 12 2 2 4-4' />
                    </svg>
                    {busy ? 'Placing both trades...' : confirming ? `Confirm: trade REAL money (${money(cost)} ${currency})` : 'Execute hedge'}
                </button>

                {(err || problem) && <p className='gdh__note gdh__note--err'>{err || problem}</p>}
                {last && (
                    <p className='gdh__note'>
                        Over {over}: {txt(last.a)} · Under {under}: {txt(last.b)} · <b className={netVal >= 0 ? 'win' : 'lose'}>Net {signed(netVal)}</b>
                    </p>
                )}
            </section>
        </div>
    );
};

export default Hedging;

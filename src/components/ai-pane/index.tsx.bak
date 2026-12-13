import { useCallback, useEffect, useRef, useState } from 'react';
import { formatPrice, scanMarkets, setFocus, TSignal, useMarketFeed } from '@/components/market-feed';
import './ai-pane.scss';

const POS_KEY = 'gd_ai_pane_pos';
const BTN = 64;
const PANEL_W = 380;

type TPos = { x: number; y: number };
type TProps = { onOpenMarket: () => void };

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const loadPos = (): TPos | null => {
    try {
        const raw = localStorage.getItem(POS_KEY);
        return raw ? (JSON.parse(raw) as TPos) : null;
    } catch {
        return null;
    }
};

const Panel = ({ onClose, onOpenMarket }: { onClose: () => void; onOpenMarket: () => void }) => {
    const { series, status } = useMarketFeed();
    const latest = useRef(series);
    latest.current = series;
    const [results, setResults] = useState<TSignal[]>([]);
    const [scanning, setScanning] = useState(false);
    const [scanned_at, setScannedAt] = useState<Date | null>(null);

    const scan = useCallback(() => {
        setScanning(true);
        setTimeout(() => {
            setResults(scanMarkets(latest.current));
            setScannedAt(new Date());
            setScanning(false);
        }, 1200);
    }, []);

    useEffect(() => {
        scan();
        const id = setInterval(scan, 30_000);
        return () => clearInterval(id);
    }, [scan]);

    return (
        <>
            <div className='gd-ai__head'>
                <div>
                    <strong>AI Market Scanner</strong>
                    <span className={`gd-ai__status ${status === 'live' ? 'is-live' : 'is-demo'}`}>
                        {status === 'live' ? 'Live ticks' : 'Demo data'}
                    </span>
                </div>
                <button className='gd-ai__close' onClick={onClose} aria-label='Close'>
                    ×
                </button>
            </div>

            <div className='gd-ai__bar'>
                <button className='gd-ai__scan' onClick={scan} disabled={scanning}>
                    {scanning ? 'Scanning markets...' : 'Scan markets'}
                </button>
                <span>{scanned_at ? `Last scan ${scanned_at.toLocaleTimeString()}` : ''}</span>
            </div>

            <ul className='gd-ai__list'>
                {scanning && !results.length && <li className='gd-ai__empty'>Reading recent ticks...</li>}
                {!scanning && !results.length && <li className='gd-ai__empty'>Collecting ticks. Try again in a few seconds.</li>}
                {results.map(r => (
                    <li key={r.symbol}>
                        <button
                            onClick={() => {
                                setFocus(r.symbol);
                                onOpenMarket();
                                onClose();
                            }}
                        >
                            <span className='gd-ai__name'>
                                {r.name}
                                <small>
                                    {formatPrice(r.price)} · RSI {r.rsi} · {r.change >= 0 ? '+' : ''}
                                    {r.change.toFixed(2)}%
                                </small>
                            </span>
                            <span className={`gd-ai__bias gd-ai__bias--${r.bias.toLowerCase()}`}>{r.bias}</span>
                            <span className='gd-ai__meter'>
                                <i className={`gd-ai__bias--${r.bias.toLowerCase()}`} style={{ width: `${Math.max(6, r.strength)}%` }} />
                            </span>
                        </button>
                    </li>
                ))}
            </ul>

            <p className='gd-ai__note'>
                Momentum scan of recent ticks (EMA trend + RSI). It shows what the market is doing now, not what it will do. Not
                financial advice.
            </p>
        </>
    );
};

/** Draggable floating AI button that opens a market scanner. Position is remembered. */
const AiPane = ({ onOpenMarket }: TProps) => {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState<TPos | null>(loadPos);
    const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
    const drag = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);

    useEffect(() => {
        const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const current: TPos = pos
        ? { x: clamp(pos.x, 8, vp.w - BTN - 8), y: clamp(pos.y, 8, vp.h - BTN - 8) }
        : { x: vp.w - BTN - 24, y: vp.h - BTN - 90 };

    const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { dx: e.clientX - current.x, dy: e.clientY - current.y, sx: e.clientX, sy: e.clientY, moved: false };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
        const d = drag.current;
        if (!d) return;
        if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.moved = true;
        setPos({ x: clamp(e.clientX - d.dx, 8, vp.w - BTN - 8), y: clamp(e.clientY - d.dy, 8, vp.h - BTN - 8) });
    };
    const onPointerUp = () => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        if (d.moved) {
            try {
                localStorage.setItem(POS_KEY, JSON.stringify(pos));
            } catch {
                /* ignore */
            }
        } else {
            setOpen(o => !o);
        }
    };

    const is_mobile = vp.w <= 768;
    const panel_style: React.CSSProperties = is_mobile
        ? {}
        : (() => {
              const left = clamp(current.x + BTN - PANEL_W, 8, vp.w - PANEL_W - 8);
              const in_lower_half = current.y > vp.h / 2;
              return in_lower_half
                  ? { left, bottom: vp.h - current.y + 12, maxHeight: Math.max(240, current.y - 24) }
                  : { left, top: current.y + BTN + 12, maxHeight: Math.max(240, vp.h - current.y - BTN - 24) };
          })();

    return (
        <>
            {open && (
                <section className={`gd-ai__panel ${is_mobile ? 'is-sheet' : ''}`} style={panel_style} role='dialog' aria-label='AI market scanner'>
                    <Panel onClose={() => setOpen(false)} onOpenMarket={onOpenMarket} />
                </section>
            )}
            <button
                className={`gd-ai__fab ${open ? 'is-open' : ''}`}
                style={{ left: current.x, top: current.y }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setOpen(o => !o)}
                aria-label='AI market scanner'
                aria-expanded={open}
            >
                AI
                <i />
            </button>
        </>
    );
};

export default AiPane;

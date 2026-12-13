import { useEffect, useRef, useState } from 'react';
import ScannerPanel from './scanner-panel';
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

/** Draggable floating AI button that opens a market scanner. Position is remembered. */
const AiPane = (_props: TProps) => {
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

    const APP_ID = '35b1nhzmyu9vNqWWvvKEx'; // Deriv app ID from the developer portal
    const account = { type: 'demo' as const, balance: '0.00', currency: 'USD' }; // TODO: read from your account store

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
                <section className={`gd-ai__panel is-light ${is_mobile ? 'is-sheet' : ''}`} style={panel_style} role='dialog' aria-label='AI market scanner'>
                    <ScannerPanel onClose={() => setOpen(false)} appId={APP_ID} account={account} />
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


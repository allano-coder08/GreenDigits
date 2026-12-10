import { useEffect, useState } from 'react';
import './boot-splash.scss';

const BRAND_NAME = 'GreenDigits';
const TAGLINE = 'Analytics • Bots • Signals';
const DURATION_MS = 2600;
const FADE_MS = 500;

const STATUS_STEPS = ['Connecting Markets', 'Loading Strategies', 'Syncing Account', 'Almost Ready'];

// Fixed layout (no Math.random) so the floating cash/dots don't jump on re-render.
const BILLS = [
    { left: '15%', top: '22%', rot: '-6deg', delay: '0s', dur: '7s' },
    { left: '55%', top: '9%', rot: '-38deg', delay: '-2s', dur: '9s' },
    { left: '65%', top: '19%', rot: '-12deg', delay: '-4s', dur: '6s' },
    { left: '75%', top: '29%', rot: '4deg', delay: '-1s', dur: '8s' },
    { left: '90%', top: '4%', rot: '-35deg', delay: '-3s', dur: '10s' },
    { left: '30%', top: '2%', rot: '25deg', delay: '-5s', dur: '9s' },
    { left: '2%', top: '60%', rot: '30deg', delay: '-6s', dur: '8s' },
    { left: '82%', top: '68%', rot: '-18deg', delay: '-2.5s', dur: '11s' },
];

const DOTS = [
    { left: '84%', top: '36%' },
    { left: '67%', top: '46%' },
];

/**
 * Full-screen "boot sequence" overlay shown every time the site opens.
 * Mounted outside the router so it covers the app while it loads.
 */
const BootSplash = () => {
    const [progress, setProgress] = useState(0);
    const [phase, setPhase] = useState<'show' | 'hide' | 'gone'>('show');

    useEffect(() => {
        const start = performance.now();
        let raf = 0;
        const tick = (now: number) => {
            const t = Math.min((now - start) / DURATION_MS, 1);
            setProgress(Math.round((1 - Math.pow(1 - t, 2.2)) * 100));
            if (t < 1) raf = requestAnimationFrame(tick);
            else setPhase('hide');
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, []);

    useEffect(() => {
        if (phase !== 'hide') return;
        const id = setTimeout(() => setPhase('gone'), FADE_MS);
        return () => clearTimeout(id);
    }, [phase]);

    if (phase === 'gone') return null;

    const step = Math.min(Math.floor(progress / (100 / STATUS_STEPS.length)), STATUS_STEPS.length - 1);

    return (
        <div className={`gd-splash${phase === 'hide' ? ' gd-splash--hide' : ''}`} role='status' aria-live='polite'>
            <div className='gd-splash__backdrop' aria-hidden='true'>
                <img className='gd-splash__backdrop-logo' src='/greendigits-logo.svg' alt='' />
            </div>
            <div className='gd-splash__grid' aria-hidden='true' />

            <div className='gd-splash__floaters' aria-hidden='true'>
                {BILLS.map((b, i) => (
                    <span
                        key={i}
                        className='gd-splash__bill'
                        style={
                            {
                                left: b.left,
                                top: b.top,
                                '--rot': b.rot,
                                animationDelay: b.delay,
                                animationDuration: b.dur,
                            } as React.CSSProperties
                        }
                    >
                        $
                    </span>
                ))}
                {DOTS.map((d, i) => (
                    <span key={i} className='gd-splash__dot' style={{ left: d.left, top: d.top }} />
                ))}
            </div>

            <div className='gd-splash__card'>
                <div className='gd-splash__header'>
                    <div className='gd-splash__logo' aria-hidden='true'>
                        <svg viewBox='0 0 64 64' width='100%' height='100%'>
                            <path d='M16 14 L48 50 M48 14 L16 50' stroke='#fff' strokeWidth='3' strokeLinecap='round' />
                        </svg>
                    </div>
                    <div className='gd-splash__brand'>
                        <h1 className='gd-splash__title'>{BRAND_NAME}</h1>
                        <p className='gd-splash__tagline'>{TAGLINE}</p>
                    </div>
                </div>

                <div className='gd-splash__chart' aria-hidden='true'>
                    <svg viewBox='0 0 556 138' preserveAspectRatio='none' width='100%' height='100%'>
                        <defs>
                            <linearGradient id='gd-splash-line' x1='0' x2='1' y1='0' y2='0'>
                                <stop offset='0%' stopColor='#b91c1c' />
                                <stop offset='100%' stopColor='#ef4444' />
                            </linearGradient>
                        </defs>
                        <path className='gd-splash__line' d='M0 92 L556 34' pathLength='1' />
                    </svg>
                </div>

                <div className='gd-splash__status'>
                    <span className='gd-splash__spinner' />
                    <span>Initializing {BRAND_NAME} session...</span>
                </div>
                <p className='gd-splash__step'>{STATUS_STEPS[step]}</p>

                <div className='gd-splash__bar'>
                    <div className='gd-splash__bar-fill' style={{ width: `${progress}%` }} />
                </div>
                <div className='gd-splash__percent'>{progress}%</div>

                <p className='gd-splash__copy'>
                    © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
                </p>
            </div>
        </div>
    );
};

export default BootSplash;

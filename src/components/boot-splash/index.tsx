import { useEffect, useState } from 'react';
import './boot-splash.scss';

const DURATION_MS = 2600;
const FADE_MS = 500;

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

    return (
        <div className={`gd-splash${phase === 'hide' ? ' gd-splash--hide' : ''}`} role='status' aria-live='polite'>
            <div className='gd-splash__card'>
                <h1 className='gd-splash__title'>GreenDigits</h1>
                <p className='gd-splash__subtitle'>GreenDigits Trading Workspace</p>
                <div className='gd-splash__dots' aria-hidden='true'>
                    <span />
                    <span />
                    <span />
                </div>
                <p className='gd-splash__status'>Initializing D-Bot...</p>
                <div className='gd-splash__bar'>
                    <div className='gd-splash__bar-fill' style={{ width: `${progress}%` }} />
                </div>
                <div className='gd-splash__meta'>
                    <span>Boot sequence</span>
                    <span>{progress}%</span>
                </div>
            </div>
        </div>
    );
};

export default BootSplash;

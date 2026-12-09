import { useEffect, useState } from 'react';
import { generateOAuthURL } from '@/components/shared';
import './landing-page.scss';

// Starting values for the ticker. They are decorative: the numbers drift on their own
// every second or so to give the page motion. Swap `tick()` for a real feed if you want live data.
const MARKETS: { name: string; pct: number }[] = [
    { name: 'Step Index', pct: 0.41 },
    { name: 'Range Break 100', pct: 1.17 },
    { name: 'Jump 100 Index', pct: -0.63 },
    { name: 'Volatility 25', pct: 0.88 },
    { name: 'Bear Market Index', pct: 2.09 },
    { name: 'Bull Market Index', pct: -0.31 },
    { name: 'Volatility 75', pct: 0.52 },
    { name: 'Boom 1000 Index', pct: -1.24 },
    { name: 'Crash 500 Index', pct: 0.97 },
    { name: 'Jump 500 Index', pct: -0.18 },
];

const FEATURES = [
    {
        title: 'Free Deriv bots',
        text: 'Load ready-made bots or import your own strategy in seconds.',
        icon: 'M12 3v3m-6 4h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm3 4v1m6-1v1M4 14H2m20 0h-2',
    },
    {
        title: 'Visual bot builder',
        text: 'Drag and drop blocks to build and automate your trades.',
        icon: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm12 0v7m-3.5-3.5h7',
    },
    {
        title: 'Live charts',
        text: 'Technical indicators and market analysis tools in one workspace.',
        icon: 'M3 3v18h18M7 15l4-4 3 3 6-7',
    },
];

// Add real trader reviews here. The "What Traders Are Saying" section and nav link only appear when this has entries.
// Example: { name: 'Name', role: 'Synthetic indices trader', text: 'What they said.' }
const REVIEWS: { name: string; role?: string; text: string }[] = [];

type TLandingPageProps = { onEnter: () => void; onConnectToken?: () => void };

const Icon = ({ d }: { d: string }) => (
    <svg viewBox='0 0 24 24' width='1em' height='1em' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d={d} />
    </svg>
);

const CANDLES = Array.from({ length: 9 });

const LandingPage = ({ onEnter, onConnectToken }: TLandingPageProps) => {
    const [busy, setBusy] = useState(false);
    const [show_risk, setShowRisk] = useState(false);
    const [ticks, setTicks] = useState(() => MARKETS.map(m => ({ ...m, dir: 0, n: 0 })));
    const is_auth_configured = Boolean(process.env.NEXT_PUBLIC_DERIV_APP_ID);

    // Live-moving prices
    useEffect(() => {
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        const id = setInterval(() => {
            setTicks(prev =>
                prev.map(t => {
                    if (Math.random() > 0.4) return t;
                    const step = (Math.random() * 0.14 + 0.01) * (Math.random() > 0.5 ? 1 : -1);
                    const pct = Math.max(-5, Math.min(5, Math.round((t.pct + step) * 100) / 100));
                    return { ...t, pct, dir: step > 0 ? 1 : -1, n: t.n + 1 };
                })
            );
        }, 1100);
        return () => clearInterval(id);
    }, []);

    // Close the disclaimer with Esc
    useEffect(() => {
        if (!show_risk) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowRisk(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [show_risk]);

    const go = async (kind?: 'registration') => {
        if (busy || !is_auth_configured) return;
        setBusy(true);
        try {
            const url = kind ? await generateOAuthURL(kind) : await generateOAuthURL();
            if (url) window.location.replace(url);
            else setBusy(false);
        } catch (error) {
            console.error('Auth redirection failed:', error);
            setBusy(false);
        }
    };

    const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    const has_reviews = REVIEWS.length > 0;

    return (
        <div className='gd-landing'>
            <div className='gd-landing__bg' aria-hidden='true'>
                <svg className='gd-landing__waves' viewBox='0 0 1440 700' preserveAspectRatio='none'>
                    <defs>
                        <linearGradient id='gd-wave' x1='0' x2='1'>
                            <stop offset='0' stopColor='#3b82f6' stopOpacity='0' />
                            <stop offset='0.5' stopColor='#3b6cff' stopOpacity='0.7' />
                            <stop offset='1' stopColor='#6366f1' stopOpacity='0' />
                        </linearGradient>
                    </defs>
                    <path className='gd-landing__wave gd-landing__wave--a' d='M-50 330 C 250 420 520 640 800 600 S 1250 380 1500 330' />
                    <path className='gd-landing__wave gd-landing__wave--b' d='M-50 400 C 300 470 560 690 860 640 S 1280 470 1500 420' />
                    <path className='gd-landing__wave gd-landing__wave--c' d='M-50 250 C 200 330 480 560 760 540 S 1200 300 1500 250' />
                </svg>
                <div className='gd-landing__candles gd-landing__candles--left'>
                    {CANDLES.map((_, i) => (
                        <span key={i} />
                    ))}
                </div>
                <div className='gd-landing__candles gd-landing__candles--right'>
                    {CANDLES.map((_, i) => (
                        <span key={i} />
                    ))}
                </div>
            </div>

            <header className='gd-landing__header'>
                <div className='gd-landing__brand'>
                    <div className='gd-landing__logo'>GreenDigits</div>
                    <div className='gd-landing__powered'>
                        powered by <b>deriv</b>
                    </div>
                </div>
                <nav className='gd-landing__nav' aria-label='Sections'>
                    <button onClick={() => scrollTo('gd-tools')}>Explore tools</button>
                    {has_reviews && <button onClick={() => scrollTo('gd-reviews')}>Trader reviews</button>}
                </nav>
                <div className='gd-landing__actions'>
                    <button className='gd-btn gd-btn--outline' disabled={!is_auth_configured || busy} onClick={() => go()}>
                        Log In
                    </button>
                    <button className='gd-btn gd-btn--primary' disabled={!is_auth_configured || busy} onClick={() => go('registration')}>
                        Get Started
                    </button>
                </div>
            </header>

            <div className='gd-landing__ticker' aria-hidden='true'>
                <div className='gd-landing__ticker-track'>
                    {[0, 1].map(copy =>
                        ticks.map(t => (
                            <span key={`${copy}-${t.name}`} className={`gd-landing__ticker-item ${t.pct >= 0 ? 'is-up' : 'is-down'}`}>
                                <svg viewBox='0 0 24 24' width='1.6rem' height='1.6rem' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                                    {t.pct >= 0 ? <path d='M3 17l6-6 4 4 8-8m0 0h-5m5 0v5' /> : <path d='M3 7l6 6 4-4 8 8m0 0h-5m5 0v-5' />}
                                </svg>
                                <span className='gd-landing__ticker-name'>{t.name}</span>
                                <span key={t.n} className={`gd-landing__ticker-pct ${t.dir > 0 ? 'flash-up' : t.dir < 0 ? 'flash-down' : ''}`}>
                                    {t.pct >= 0 ? '+' : ''}
                                    {t.pct.toFixed(2)}%
                                </span>
                            </span>
                        ))
                    )}
                </div>
            </div>

            <main className='gd-landing__hero'>
                <h1 className='gd-landing__headline'>Trade with better structure</h1>
                <p className='gd-landing__sub'>
                    Free Deriv bots, live charts and technical indicators in one workspace, so every decision is backed by data.
                </p>
                <div className='gd-landing__cta'>
                    <button className='gd-btn gd-btn--primary gd-btn--lg' disabled={!is_auth_configured || busy} onClick={() => go()}>
                        Log In and Trade
                    </button>
                    <button className='gd-btn gd-btn--outline gd-btn--lg' disabled={!is_auth_configured || busy} onClick={() => go('registration')}>
                        <Icon d='M13 2 4 14h7l-1 8 9-12h-7l1-8Z' />
                        Create Free Account
                    </button>
                </div>
                <div className='gd-landing__token'>
                    <span>Have an API token?</span>
                    <button onClick={onConnectToken ?? onEnter}>
                        <Icon d='M15 7a4 4 0 1 1-3.5 5.9L4 20.5V22H2v-2l.5-.5L10 12A4 4 0 0 1 15 7Z' />
                        Connect with token
                        <Icon d='m9 6 6 6-6 6' />
                    </button>
                </div>
            </main>

            <section id='gd-tools' className='gd-landing__cards'>
                {FEATURES.map(f => (
                    <article key={f.title} className='gd-landing__card'>
                        <span className='gd-landing__card-icon'>
                            <Icon d={f.icon} />
                        </span>
                        <h3>{f.title}</h3>
                        <p>{f.text}</p>
                    </article>
                ))}
            </section>

            {has_reviews && (
                <section id='gd-reviews' className='gd-landing__reviews'>
                    <h2>What Traders Are Saying</h2>
                    <div className='gd-landing__review-grid'>
                        {REVIEWS.map(r => (
                            <figure key={r.name} className='gd-landing__review'>
                                <blockquote>{r.text}</blockquote>
                                <figcaption>
                                    <b>{r.name}</b>
                                    {r.role && <span>{r.role}</span>}
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </section>
            )}

            <button className='gd-landing__risk' onClick={() => setShowRisk(true)}>
                <Icon d='M12 3 2 21h20L12 3Zm0 7v5m0 3h.01' />
                Risk Disclaimer
            </button>

            {show_risk && (
                <div className='gd-landing__modal' role='dialog' aria-modal='true' aria-label='Risk Disclaimer' onClick={() => setShowRisk(false)}>
                    <div className='gd-landing__modal-box' onClick={e => e.stopPropagation()}>
                        <h2>Risk Disclaimer</h2>
                        <p>
                            Deriv offers complex derivatives, such as options and contracts for difference (CFDs). These
                            products may not be suitable for all clients, and trading them puts you at risk. Trading
                            can result in the loss of all the capital you invest. Only trade with money you can afford
                            to lose.
                        </p>
                        <button className='gd-btn gd-btn--primary' autoFocus onClick={() => setShowRisk(false)}>
                            I understand
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LandingPage;
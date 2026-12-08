import { useEffect, useState } from 'react';
import { generateOAuthURL } from '@/components/shared';
import './landing-page.scss';

const HEADLINE = 'Real-time market insights';
const TICKER = [
    'Jump 500 Index',
    'Volatility 25',
    'Bear Market Index',
    'Bull Market Index',
    'Volatility 100',
    'Volatility 75',
    'Boom 1000 Index',
    'Crash 500 Index',
];
const FEATURES = [
    { icon: '🤖', title: 'Free Deriv bots', text: 'Load ready-made bots or import your own strategy in seconds.' },
    { icon: '🧩', title: 'Visual bot builder', text: 'Drag and drop blocks to build and automate your trades.' },
    { icon: '📈', title: 'Live charts', text: 'Technical indicators and market analysis tools in one workspace.' },
];

type TLandingPageProps = { onEnter: () => void };

const LandingPage = ({ onEnter }: TLandingPageProps) => {
    const [typed, setTyped] = useState('');
    const [busy, setBusy] = useState(false);
    const [show_risk, setShowRisk] = useState(false);
    const is_auth_configured = Boolean(process.env.NEXT_PUBLIC_DERIV_APP_ID);

    useEffect(() => {
        let i = 0;
        const id = setInterval(() => {
            i += 1;
            setTyped(HEADLINE.slice(0, i));
            if (i >= HEADLINE.length) clearInterval(id);
        }, 70);
        return () => clearInterval(id);
    }, []);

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

    return (
        <div className='gd-landing'>
            <div className='gd-landing__flames' aria-hidden='true'>
                {Array.from({ length: 7 }).map((_, i) => (
                    <span key={i} />
                ))}
            </div>

            <header className='gd-landing__header'>
                <div className='gd-landing__brand'>
                    <div className='gd-landing__logo'>
                        Green<b>Digits</b>
                    </div>
                    <div className='gd-landing__powered'>
                        powered by <b>deriv</b>
                    </div>
                </div>
                <span className='gd-landing__domain'>{window.location.hostname}</span>
                <div className='gd-landing__actions'>
                    <button className='gd-btn gd-btn--ghost' disabled={!is_auth_configured || busy} onClick={() => go()}>
                        Log in
                    </button>
                    <button
                        className='gd-btn gd-btn--accent'
                        disabled={!is_auth_configured || busy}
                        onClick={() => go('registration')}
                    >
                        Get Started
                    </button>
                </div>
            </header>

            <div className='gd-landing__ticker' aria-hidden='true'>
                <div className='gd-landing__ticker-track'>
                    {[...TICKER, ...TICKER].map((name, i) => (
                        <span
                            key={i}
                            className={`gd-landing__ticker-item gd-landing__ticker-item--c${(i % TICKER.length) % 3}`}
                        >
                            <i /> {name}
                        </span>
                    ))}
                </div>
            </div>

            <main className='gd-landing__hero'>
                <span className='gd-landing__badge'>Free Deriv bots, automation, and trading tools in one workspace</span>
                <h1 className='gd-landing__headline'>
                    {typed}
                    <span className='gd-landing__cursor' />
                </h1>
                <p className='gd-landing__sub'>
                    Access live charts, technical indicators, and market analysis tools to make data-driven decisions.
                </p>
                <div className='gd-landing__cta'>
                    <button className='gd-btn gd-btn--accent gd-btn--lg' disabled={!is_auth_configured || busy} onClick={() => go()}>
                        → Log In and Trade
                    </button>
                    <button
                        className='gd-btn gd-btn--white gd-btn--lg'
                        disabled={!is_auth_configured || busy}
                        onClick={() => go('registration')}
                    >
                        Create Free Account
                    </button>
                </div>
                {!is_auth_configured && (
                    <button className='gd-landing__enter' onClick={onEnter}>
                        Login is not configured yet - open the workspace anyway
                    </button>
                )}
            </main>

            <section className='gd-landing__cards'>
                {FEATURES.map(f => (
                    <article key={f.title} className='gd-landing__card'>
                        <span className='gd-landing__card-icon'>{f.icon}</span>
                        <h3>{f.title}</h3>
                        <p>{f.text}</p>
                    </article>
                ))}
            </section>

            <button className='gd-landing__risk' onClick={() => setShowRisk(true)}>
                ⚠ Risk Disclaimer
            </button>

            {show_risk && (
                <div className='gd-landing__modal' role='dialog' aria-modal='true' onClick={() => setShowRisk(false)}>
                    <div className='gd-landing__modal-box' onClick={e => e.stopPropagation()}>
                        <h2>Risk Disclaimer</h2>
                        <p>
                            Deriv offers complex derivatives, such as options and contracts for difference (CFDs). These
                            products may not be suitable for all clients, and trading them puts you at risk. Trading
                            can result in the loss of all the capital you invest. Only trade with money you can afford
                            to lose.
                        </p>
                        <button className='gd-btn gd-btn--accent' onClick={() => setShowRisk(false)}>
                            I understand
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LandingPage;

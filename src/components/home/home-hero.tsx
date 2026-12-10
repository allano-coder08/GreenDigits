import { observer } from 'mobx-react-lite';
import { DBOT_TABS } from '@/constants/bot-contents';
import { useStore } from '@/hooks/useStore';
import {
    formatPrice,
    lastPrice,
    MARKETS,
    setFocus,
    setTimeframe,
    TIMEFRAMES,
    useMarketFeed,
    windowTicks,
} from '@/components/market-feed';
import { useDevice } from '@deriv-com/ui';
import { buildPath, downsample } from './charts';
import MarketTicker from './market-ticker';
import Robot from './robot';
import './home-hero.scss';


type TProps = { handleTabChange: (tab: number) => void };

const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
};

const timeLabel = (epoch: number) => {
    const d = new Date(epoch * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const Icon = ({ d }: { d: string }) => (
    <svg viewBox='0 0 24 24' width='1em' height='1em' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d={d} />
    </svg>
);

const HomeHero = observer(({ handleTabChange }: TProps) => {
    const { load_modal, dashboard } = useStore();
    const { isDesktop } = useDevice();
    const { status, focus, tf, seconds, series } = useMarketFeed();

    const market = MARKETS.find(m => m.symbol === focus) ?? MARKETS[0];
    const ticks = windowTicks(series[focus], seconds);
    const price = lastPrice(series[focus]);
    const first = ticks[0]?.p ?? price ?? 0;
    const change = price !== null ? price - first : 0;
    const pct = first ? (change / first) * 100 : 0;
    const up = change >= 0;

    const chart = buildPath(downsample(ticks, 160), 600, 220, 14);
    const range = chart.max - chart.min;
    const y_labels = [0, 1, 2, 3, 4].map(i => chart.max - (range / 4) * i);
    const x_labels = [0, 1, 2, 3, 4].map(i => {
        const t = ticks[Math.min(ticks.length - 1, Math.floor((ticks.length - 1) * (i / 4)))];
        return t ? timeLabel(t.t) : '';
    });

    const robot_up = (() => {
        const r = (series[focus]?.ticks ?? []).slice(-30);
        return r.length < 2 ? true : r[r.length - 1].p >= r[0].p;
    })();

    const openLoader = () => {
        load_modal.toggleLoadModal();
        load_modal.setActiveTabIndex(isDesktop ? 1 : 0);
        dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
    };

    const stats = [
        {
            value: load_modal.dashboard_strategies?.length ?? 0,
            label: 'Saved strategies',
            hint: 'Open your bots',
            icon: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm12 0v7m-3.5-3.5h7',
            tab: DBOT_TABS.BOT_BUILDER,
        },
        {
            value: MARKETS.length,
            label: 'Markets tracked',
            hint: 'Open charts',
            icon: 'M3 3v18h18M7 15l4-4 3 3 6-7',
            tab: DBOT_TABS.CHART,
        },
        {
            value: 6,
            label: 'Tools coming soon',
            hint: 'See what is next',
            icon: 'M12 3v3m-6 4h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm3 4v1m6-1v1',
            tab: DBOT_TABS.FREE_BOTS,
        },
        {
            value: '24/7',
            label: 'Synthetic markets',
            hint: 'Always open',
            icon: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
            tab: DBOT_TABS.CHART,
        },
    ];

    return (
        <div className='gd-home'>
            <MarketTicker />

            <section className='gd-home__hero'>
                <div className='gd-home__status'>
                    <span className={`gd-home__dot ${status === 'live' ? 'is-live' : 'is-demo'}`} />
                    {status === 'live' ? 'Markets Live' : status === 'demo' ? 'Demo data' : 'Connecting...'}
                </div>

                <div className='gd-home__intro'>
                    <span className='gd-home__kicker'>GreenDigits workspace</span>
                    <h1>{greeting()}, trader</h1>
                    <p>
                        Trade smarter with automated bots, real-time market analysis and advanced tools. Discipline
                        today for a better tomorrow.
                    </p>
                    <div className='gd-home__buttons'>
                        <button className='gd-home__btn gd-home__btn--primary' onClick={() => handleTabChange(DBOT_TABS.FREE_BOTS)}>
                            Browse Free Bots
                            <Icon d='M5 12h14m-6-6 6 6-6 6' />
                        </button>
                        <button className='gd-home__btn gd-home__btn--ghost' onClick={openLoader}>
                            <Icon d='M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z' />
                            Load a Strategy
                        </button>
                    </div>
                </div>

                <div className='gd-home__robot'>
                    <Robot ticks={series[focus]?.ticks ?? []} up={robot_up} />
                </div>

                <div className='gd-home__market'>
                    <div className='gd-home__market-head'>
                        <h2>Market Overview</h2>
                        <div className='gd-home__tf' role='group' aria-label='Timeframe'>
                            {TIMEFRAMES.map(t => (
                                <button key={t.id} className={t.id === tf ? 'is-active' : ''} onClick={() => setTimeframe(t.id)}>
                                    {t.id}
                                </button>
                            ))}
                        </div>
                    </div>
                    <label className='gd-home__symbol'>
                        <select value={focus} onChange={e => setFocus(e.target.value)} aria-label='Market'>
                            {MARKETS.map(m => (
                                <option key={m.symbol} value={m.symbol}>
                                    {m.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <div className='gd-home__quote'>
                        <strong>{formatPrice(price)}</strong>
                        <span className={up ? 'is-up' : 'is-down'}>
                            {up ? '+' : ''}
                            {change.toFixed(2)} ({up ? '+' : ''}
                            {pct.toFixed(2)}%)
                        </span>
                    </div>
                    <div className={`gd-home__chart ${up ? 'is-up' : 'is-down'}`}>
                        <svg viewBox='0 0 600 220' preserveAspectRatio='none' aria-hidden='true'>
                            <defs>
                                <linearGradient id='gdh-area-up' x1='0' x2='0' y1='0' y2='1'>
                                    <stop offset='0' stopColor='#2ee59d' stopOpacity='0.35' />
                                    <stop offset='1' stopColor='#2ee59d' stopOpacity='0' />
                                </linearGradient>
                                <linearGradient id='gdh-area-down' x1='0' x2='0' y1='0' y2='1'>
                                    <stop offset='0' stopColor='#ff4d5e' stopOpacity='0.35' />
                                    <stop offset='1' stopColor='#ff4d5e' stopOpacity='0' />
                                </linearGradient>
                            </defs>
                            {[0, 1, 2, 3, 4].map(i => (
                                <line key={i} x1='0' x2='600' y1={14 + i * 48} y2={14 + i * 48} className='gd-home__grid' />
                            ))}
                            <path d={chart.area} fill={`url(#gdh-area-${up ? 'up' : 'down'})`} />
                            <path d={chart.line} className='gd-home__chart-line' fill='none' strokeWidth='2.4' strokeLinejoin='round' strokeLinecap='round' vectorEffect='non-scaling-stroke' />
                        </svg>
                        <div className='gd-home__y'>
                            {y_labels.map((v, i) => (
                                <span key={i}>{formatPrice(v)}</span>
                            ))}
                        </div>
                        {chart.last && (
                            <span className='gd-home__badge' style={{ top: `${(chart.last.y / 220) * 100}%` }}>
                                {formatPrice(price)}
                            </span>
                        )}
                    </div>
                    <div className='gd-home__x'>
                        {x_labels.map((l, i) => (
                            <span key={i}>{l}</span>
                        ))}
                    </div>
                </div>
            </section>

            <section className='gd-home__stats'>
                {stats.map(s => (
                    <button key={s.label} className='gd-home__stat' onClick={() => handleTabChange(s.tab)}>
                        <span className='gd-home__stat-icon'>
                            <Icon d={s.icon} />
                        </span>
                        <span className='gd-home__stat-text'>
                            <strong>{s.value}</strong>
                            <span>{s.label}</span>
                            <small>{s.hint}</small>
                        </span>
                        <Icon d='M7 17 17 7M9 7h8v8' />
                    </button>
                ))}
            </section>
        </div>
    );
});

export default HomeHero;

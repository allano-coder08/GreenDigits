export type TComingSoonKey = 'free_bots' | 'premium_ai_bots' | 'pulse_scanner' | 'tickpulse' | 'scan_trade' | 'confluence_ai';

export const COMING_SOON: Record<TComingSoonKey, { title: string; text: string; points: string[]; icon: string }> = {
    free_bots: {
        title: 'Free Bots',
        text: 'A library of ready-to-run Deriv bots you can load into the Bot Builder with one click.',
        points: ['One-click load into Bot Builder', 'Ready-made strategies for popular markets', 'Edit and make them your own'],
        icon: 'M12 3v3m-6 4h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm3 4v1m6-1v1M4 14H2m20 0h-2',
    },
    premium_ai_bots: {
        title: 'Premium AI Bots',
        text: 'Advanced bots with smarter entries and built-in risk controls.',
        points: ['AI-assisted entry logic', 'Built-in stake and risk limits', 'Performance tracking'],
        icon: 'm12 3 1.8 4.7L18.5 9l-4.7 1.3L12 15l-1.8-4.7L5.5 9l4.7-1.3L12 3Zm7 11 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z',
    },
    pulse_scanner: {
        title: 'Pulse AI Scanner',
        text: 'Scans all synthetic markets for momentum shifts and shows you where the action is.',
        points: ['Scans every market continuously', 'Momentum and trend strength ranking', 'Alerts when a setup appears'],
        icon: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 12m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M12 12m-10 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
    },
    tickpulse: {
        title: 'TickPulse',
        text: 'A tick-by-tick momentum view built for fast synthetic indices.',
        points: ['Live tick heartbeat', 'Digit and direction streaks', 'Works with 1-second indices'],
        icon: 'M3 12h4l2-6 4 12 2-6h6',
    },
    scan_trade: {
        title: 'Scan & Trade',
        text: 'Scan the markets and place a trade from one screen, without switching tabs.',
        points: ['Scanner and trade ticket together', 'Pick a market and go', 'Uses your connected Deriv account'],
        icon: 'M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M4 12h16',
    },
    confluence_ai: {
        title: 'Confluence AI',
        text: 'Combines several indicators into a single confluence score for each market.',
        points: ['Trend, momentum and volatility in one score', 'Clear bullish / bearish read', 'Explains why a score is high or low'],
        icon: 'M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
    },
};

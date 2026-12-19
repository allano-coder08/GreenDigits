export type TComingSoonKey = 'premium_ai_bots' | 'pulse_scanner' | 'tickpulse' | 'scan_trade' | 'confluence_ai' | 'hedging';

export const COMING_SOON: Record<TComingSoonKey, { title: string; text: string; points: string[]; icon: string }> = {
    premium_ai_bots: {
        title: 'Premium AI Bots',
        text: 'Advanced bots with smarter entries and built-in risk controls.',
        points: ['AI-assisted entry logic', 'Built-in stake and risk limits', 'Performance tracking'],
        icon: 'm12 3 1.8 4.7L18.5 9l-4.7 1.3L12 15l-1.8-4.7L5.5 9l4.7-1.3L12 3Zm7 11 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z',
    },
    pulse_scanner: {
        title: 'Digit Pulse',
        text: 'Scans all synthetic markets for momentum shifts and shows you where the action is.',
        points: ['Scans every market continuously', 'Momentum and trend strength ranking', 'Alerts when a setup appears'],
        icon: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 12m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M12 12m-10 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
    },
    tickpulse: {
        title: 'TickPulse',
        text: 'Scans every volatility market, locks the strongest entry for your trade type, and manages recovery for you.',
        points: ['Live tick scan across all volatility markets', 'Smart recovery picked by payout and martingale coverage', 'Stop-loss cap on every stake'],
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
    hedging: {
        title: 'Hedging',
        text: 'Plan two contracts together and see every outcome before you trade.',
        points: ['Digit-by-digit profit table', 'Best and worst case', 'Average per round'],
        icon: 'M12 3 4 6v6c0 4.5 3.2 7.7 8 9 4.8-1.3 8-4.5 8-9V6l-8-3Z',
    },
};

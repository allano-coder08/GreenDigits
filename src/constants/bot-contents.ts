type TTabsTitle = {
    [key: string]: string | number;
};

type TDashboardTabIndex = {
    [key: string]: number;
};

export const tabs_title: TTabsTitle = Object.freeze({
    WORKSPACE: 'Workspace',
    CHART: 'Chart',
});

export const DBOT_TABS: TDashboardTabIndex = Object.freeze({
    DASHBOARD: 0,
    BOT_BUILDER: 1,
    CHART: 2,
    FREE_BOTS: 3,
    ANALYSIS: 4,
    PREMIUM_AI_BOTS: 5,
    PULSE_SCANNER: 6,
    TICKPULSE: 7,
    SCAN_TRADE: 8,
    CONFLUENCE_AI: 9,
    TUTORIAL: 10,
});

export const MAX_STRATEGIES = 10;

export const TAB_IDS = [
    'id-dbot-dashboard',
    'id-bot-builder',
    'id-charts',
    'id-free-bots',
    'id-analysis',
    'id-premium-ai-bots',
    'id-pulse-scanner',
    'id-tickpulse',
    'id-scan-trade',
    'id-confluence-ai',
    'id-tutorials',
];

/** URL hash for each tab, in the same order as DBOT_TABS. */
export const TAB_HASHES = [
    'dashboard',
    'bot_builder',
    'chart',
    'free_bots',
    'analysis',
    'premium_ai_bots',
    'pulse_scanner',
    'tickpulse',
    'scan_trade',
    'confluence_ai',
    'tutorial',
];

export const DEBOUNCE_INTERVAL_TIME = 500;

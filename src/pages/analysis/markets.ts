export type TAnalysisMarket = { symbol: string; name: string; pip: number };

/** Volatility indices the analysis tool can read. `pip` is the number of decimals Deriv quotes the index with. */
export const ANALYSIS_MARKETS: TAnalysisMarket[] = [
    { symbol: 'R_10', name: 'Volatility 10 Index', pip: 3 },
    { symbol: 'R_25', name: 'Volatility 25 Index', pip: 3 },
    { symbol: 'R_50', name: 'Volatility 50 Index', pip: 4 },
    { symbol: 'R_75', name: 'Volatility 75 Index', pip: 4 },
    { symbol: 'R_100', name: 'Volatility 100 Index', pip: 2 },
    { symbol: '1HZ10V', name: 'Volatility 10 (1s) Index', pip: 2 },
    { symbol: '1HZ25V', name: 'Volatility 25 (1s) Index', pip: 2 },
    { symbol: '1HZ50V', name: 'Volatility 50 (1s) Index', pip: 2 },
    { symbol: '1HZ75V', name: 'Volatility 75 (1s) Index', pip: 2 },
    { symbol: '1HZ100V', name: 'Volatility 100 (1s) Index', pip: 2 },
];

export const DEFAULT_MARKET = 'R_100';

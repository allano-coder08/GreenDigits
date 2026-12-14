import { marketName, MARKETS } from './markets';
import {
    coldZ,
    coverSteps,
    fallbackPayout,
    ladder,
    losingDigits,
    proposalReq,
    RECOVERY,
    round2,
    scoreMarket,
    TContract,
    TRecoveryChoice,
    winProb,
} from './math';

export type TStage = 'scanning' | 'taken' | 'closed';
export type TConfig = {
    initial: TContract;
    recovery: TRecoveryChoice;
    stake: number;
    mult: number;
    tp: number;
    sl: number;
    minGapMs: number;
    minScore: number;
};
export type TStats = { trades: number; wins: number; losses: number; net: number; maxStake: number };
export const EMPTY_STATS: TStats = { trades: 0, wins: 0, losses: 0, net: 0, maxStake: 0 };

export type TRecRow = { contract: TContract; payout: number; live: boolean; cover: number; cold: number; best: boolean };
export type TAnalysis = {
    market: string;
    losing: number[];
    lostCount: number;
    expected: number;
    initialPayout: number;
    initialLive: boolean;
    rows: TRecRow[];
    maxSteps: number;
};

export type TEvent =
    | { type: 'stage'; stage: TStage; note: string }
    | { type: 'log'; text: string }
    | { type: 'stats'; stats: TStats }
    | { type: 'analysis'; analysis: TAnalysis }
    | { type: 'stopped'; reason: string };

export interface TQuotes {
    request: (key: string, req: object) => void;
    get: (key: string) => number | undefined;
}

export type TBrokerResult = { won: boolean; profit: number };
export interface TBroker {
    place: (symbol: string, contract: TContract, stake: number) => Promise<TBrokerResult>;
}

export const chainChance = (c: TConfig, n: number) =>
    (1 - winProb(c.initial)) * Math.pow(1 - winProb(c.recovery === 'Auto' ? 'Over 4' : c.recovery), Math.max(0, n - 1));

export class Engine {
    private cfg: TConfig;
    private buffers: Record<string, number[]>;
    private quotes: TQuotes;
    private broker: TBroker;
    private emit: (e: TEvent) => void;
    private stats: TStats = { ...EMPTY_STATS };
    private mode: 'initial' | 'recovery' = 'initial';
    private locked: string | null = null;
    private recContract: TContract | null = null;
    private real: Record<string, number> = {};
    private busy = false;
    private errors = 0;
    private lastStake = 0;
    private lastTradeAt = 0;
    private lastNoteAt = 0;
    private lastQuoteAt = 0;
    private lastAnalysisAt = 0;
    private stage: TStage = 'scanning';
    private stopped = false;
    private stopRequested: string | null = null;

    constructor(cfg: TConfig, buffers: Record<string, number[]>, quotes: TQuotes, broker: TBroker, emit: (e: TEvent) => void) {
        this.cfg = cfg;
        this.buffers = buffers;
        this.quotes = quotes;
        this.broker = broker;
        this.emit = emit;
    }

    start() {
        this.emit({ type: 'log', text: `[TickPulse] Started · ${this.cfg.initial} → Recovery ${this.cfg.recovery}` });
        this.emit({ type: 'log', text: '[TickPulse] Scanning live markets' });
        this.setStage('scanning', 'Finding the next market entry');
    }

    stop(reason = 'Stopped by user') {
        if (this.stopped) return;
        if (this.busy) {
            this.stopRequested = reason;
            this.emit({ type: 'log', text: `[TickPulse] ${reason} · monitoring pending trade` });
            return;
        }
        this.finalize(reason);
    }

    private finalize(reason: string) {
        if (this.stopped) return;
        this.stopped = true;
        this.emit({ type: 'log', text: `[TickPulse] ${reason}` });
        this.emit({ type: 'stopped', reason });
    }

    onDigit(symbol: string) {
        if (this.stopped || this.busy) return;
        const d = this.buffers[symbol];
        if (!d || !d.length) return;
        if (Date.now() - this.lastTradeAt < this.cfg.minGapMs) return;
        if (this.stage === 'closed') {
            this.setStage('scanning', this.mode === 'initial' ? 'Finding the next market entry' : 'Recovery · waiting for the next tick');
        }
        this.tryEnter(symbol);
    }

    private setStage(stage: TStage, note: string) {
        this.stage = stage;
        this.emit({ type: 'stage', stage, note });
    }

    // Real payout from a won trade first, then the live quote, then the fallback estimate.
    private payoutOf(symbol: string, c: TContract) {
        const key = `${symbol}|${c}`;
        const r = this.real[key];
        if (r !== undefined) return { rate: r, live: true };
        const q = this.quotes.get(key);
        return { rate: q ?? fallbackPayout(c), live: q !== undefined };
    }

    private requestQuotes(symbol: string) {
        this.lastQuoteAt = Date.now();
        [this.cfg.initial, ...RECOVERY].forEach(c => this.quotes.request(`${symbol}|${c}`, proposalReq(symbol, c)));
    }

    private rankRecovery(symbol: string): TRecRow[] {
        const d = this.buffers[symbol] ?? [];
        const rows: TRecRow[] = RECOVERY.map(c => {
            const { rate, live } = this.payoutOf(symbol, c);
            return {
                contract: c,
                payout: rate,
                live,
                cover: coverSteps(rate, this.cfg.stake, this.cfg.mult, this.cfg.sl),
                cold: d.length >= 100 ? coldZ(d.slice(-100), losingDigits(c)) : 0,
                best: false,
            };
        });
        rows.sort((a, b) => b.cover - a.cover || b.payout - a.payout || b.cold - a.cold);
        rows[0].best = true;
        return rows;
    }

    private emitAnalysis(symbol: string) {
        this.lastAnalysisAt = Date.now();
        const win = (this.buffers[symbol] ?? []).slice(-100);
        const losing = losingDigits(this.cfg.initial);
        const ip = this.payoutOf(symbol, this.cfg.initial);
        this.emit({
            type: 'analysis',
            analysis: {
                market: marketName(symbol),
                losing,
                lostCount: win.filter(x => losing.includes(x)).length,
                expected: (losing.length * win.length) / 10,
                initialPayout: ip.rate,
                initialLive: ip.live,
                rows: this.rankRecovery(symbol),
                maxSteps: ladder(this.cfg.stake, this.cfg.mult, this.cfg.sl).steps.length - 1,
            },
        });
    }

    private bestMarket(losing: number[]) {
        let best: { symbol: string; score: number } | null = null;
        for (const m of MARKETS) {
            const score = scoreMarket(this.buffers[m.id] ?? [], losing);
            if (!best || score > best.score) best = { symbol: m.id, score };
        }
        return best;
    }

    private tryEnter(symbol: string) {
        const contract: TContract = this.mode === 'initial' ? this.cfg.initial : (this.recContract ?? 'Over 4');
        const losing = losingDigits(contract);
        let target: string;

        if (this.mode === 'initial') {
            const best = this.bestMarket(losing);
            if (!best || best.score < this.cfg.minScore) {
                const now = Date.now();
                if (now - this.lastNoteAt > 10000) {
                    this.lastNoteAt = now;
                    this.emit({ type: 'log', text: '[TickPulse] Collecting ticks and ranking markets' });
                }
                return;
            }
            const lockScore = this.locked ? scoreMarket(this.buffers[this.locked] ?? [], losing) : -Infinity;
            target = this.locked && lockScore >= this.cfg.minScore ? this.locked : best.symbol;
            if (target !== this.locked) {
                this.locked = target;
                this.emit({ type: 'log', text: `[TickPulse] Locked to ${marketName(target)} · waiting for live tick` });
                this.requestQuotes(target);
                this.emitAnalysis(target);
            }
            const now = Date.now();
            if (now - this.lastQuoteAt > 30000) this.requestQuotes(target);
            if (now - this.lastAnalysisAt > 4000) this.emitAnalysis(target);
            if (symbol !== target) return;
            const buf = this.buffers[target];
            if (losing.includes(buf[buf.length - 1])) return; // enter after a winning digit
        } else {
            if (!this.locked || symbol !== this.locked) return;
            target = this.locked;
        }
        this.buy(target, contract);
    }

    private buy(symbol: string, contract: TContract) {
        const stake = this.mode === 'initial' ? this.cfg.stake : round2(this.lastStake * this.cfg.mult);
        if (this.stats.net - stake < -this.cfg.sl) {
            this.stop(`Stop loss: the next stake (${stake.toFixed(2)}) would pass your ${this.cfg.sl} limit`);
            return;
        }
        this.busy = true;
        this.lastTradeAt = Date.now();
        this.stats = { ...this.stats, maxStake: Math.max(this.stats.maxStake, stake) };
        this.emit({ type: 'stats', stats: this.stats });
        this.emit({ type: 'log', text: `[TickPulse] Buying ${contract} on ${marketName(symbol)} · stake ${stake.toFixed(2)}` });
        this.setStage('taken', 'Trade in progress');

        this.broker
            .place(symbol, contract, stake)
            .then(res => this.settle(symbol, contract, stake, res))
            .catch((e: unknown) => this.failed(e));
    }

    private failed(e: unknown) {
        this.busy = false;
        this.errors++;
        this.lastTradeAt = Date.now();
        this.emit({ type: 'log', text: `[TickPulse] Order failed: ${e instanceof Error ? e.message : String(e)}` });
        if (e instanceof Error && e.name === 'SettlementTimeout') {
            this.finalize('Stopped: settlement not confirmed. Check your Transactions tab before starting again');
            return;
        }
        this.setStage('scanning', 'Order failed · retrying on the next tick');
        if (this.stopRequested) {
            this.finalize(this.stopRequested);
            return;
        }
        if (this.errors >= 3) this.finalize('Stopped after 3 failed orders');
    }

    private settle(symbol: string, contract: TContract, stake: number, res: TBrokerResult) {
        this.busy = false;
        this.errors = 0;
        this.lastStake = stake;
        const pnl = round2(res.profit);
        this.stats = {
            ...this.stats,
            trades: this.stats.trades + 1,
            wins: this.stats.wins + (res.won ? 1 : 0),
            losses: this.stats.losses + (res.won ? 0 : 1),
            net: round2(this.stats.net + pnl),
        };
        if (res.won && stake > 0) this.real[`${symbol}|${contract}`] = pnl / stake;
        this.emit({ type: 'stats', stats: this.stats });
        this.emit({ type: 'log', text: res.won ? `Profit amount: ${pnl.toFixed(2)}` : `Loss amount: ${pnl.toFixed(2)}` });
        this.emit({ type: 'log', text: `[TickPulse] Settlement confirmed · ${marketName(symbol)}` });
        this.setStage('closed', res.won ? 'Trade won' : 'Trade lost');

        if (res.won) {
            if (this.mode === 'recovery') this.emit({ type: 'log', text: '[TickPulse] Recovery win · back to the initial trade' });
            this.mode = 'initial';
            this.recContract = null;
        } else if (this.mode === 'initial') {
            const rows = this.rankRecovery(symbol);
            const row = this.cfg.recovery === 'Auto' ? rows[0] : (rows.find(r => r.contract === this.cfg.recovery) ?? rows[0]);
            this.recContract = row.contract;
            this.mode = 'recovery';
            this.emit({
                type: 'log',
                text: `[TickPulse] Recovery: ${row.contract} · payout ${row.payout.toFixed(2)} (${row.live ? 'live' : 'estimate'}) · covers ${row.cover} step(s)`,
            });
        }

        if (this.stopRequested) {
            this.finalize(this.stopRequested);
            return;
        }
        if (this.stats.net >= this.cfg.tp) this.finalize('Take profit reached');
    }
}

import { TPick } from './digit-stats';
import { TSettings } from './risk';

export type TBotConfig = {
    symbol: string;
    contractType: 'DIGITOVER' | 'DIGITUNDER' | 'DIGITEVEN' | 'DIGITODD' | 'DIGITMATCH' | 'DIGITDIFF';
    barrier?: number;
    recovery?: { contractType: 'DIGITOVER' | 'DIGITUNDER'; barrier: number };
    stake: number;
    martingale: number;
    takeProfit: number;
    stopLossCount: number;
};

const MAP: Record<string, TBotConfig['contractType']> = {

    Over: 'DIGITOVER',
    Under: 'DIGITUNDER',
    Even: 'DIGITEVEN',
    Odd: 'DIGITODD',
    Matches: 'DIGITMATCH',
    Differs: 'DIGITDIFF',
};

export const buildConfig = (pick: TPick, s: TSettings): TBotConfig => {
    const [word, num] = pick.contract.split(' ');
    const [recWord, recNum] = pick.recovery ? pick.recovery.split(' ') : [];
    return {
        symbol: pick.symbol,
        contractType: MAP[word],
        barrier: num !== undefined ? Number(num) : undefined,
        recovery: recWord ? { contractType: MAP[recWord] as 'DIGITOVER' | 'DIGITUNDER', barrier: Number(recNum) } : undefined,

        stake: s.stake,
        martingale: s.mult,
        takeProfit: s.tp,
        stopLossCount: s.sl,
    };
};

// TODO: replace the event with your fork's real "load strategy into Blockly" call.
export async function loadBot(pick: TPick, settings: TSettings, run: boolean): Promise<void> {
    const config = buildConfig(pick, settings);
    window.dispatchEvent(new CustomEvent('gd-load-strategy', { detail: { config, run } }));
}

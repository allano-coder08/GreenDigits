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

export const buildConfig = (pick: TPick, s: TSettings): TBotConfig => {
    const [word, num] = pick.contract.split(' ');

    const barrier = num !== undefined ? Number(num) : undefined;
    const map: Record<string, TBotConfig['contractType']> = {
        Over: 'DIGITOVER',
        Under: 'DIGITUNDER',
        Even: 'DIGITEVEN',
        Odd: 'DIGITODD',
        Matches: 'DIGITMATCH',
        Differs: 'DIGITDIFF',
    };
    const recoveryBarrier = pick.recovery ? Number(pick.recovery.split(' ')[1]) : undefined;

    return {
        symbol: pick.symbol,
        contractType: map[word],
        barrier,
        recovery: recoveryBarrier !== undefined ? { contractType: 'DIGITUNDER', barrier: recoveryBarrier } : undefined,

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
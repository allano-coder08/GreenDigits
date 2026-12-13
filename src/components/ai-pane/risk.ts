export type TSettings = {
    type: 'matches_differs' | 'even_odd' | 'over_under' | 'rise_fall';
    stake: number;
    mult: number;
    tp: number;
    sl: number; // number of losses
};

export const worstCase = (stake: number, mult: number, losses: number) =>
    mult === 1 ? stake * losses : (stake * (Math.pow(mult, losses) - 1)) / (mult - 1);
// stake 1, ×2, 5 losses → 31

export const validate = (s: TSettings): string => {
    if (!(s.stake > 0)) return 'Stake must be greater than 0.';
    if (!(s.mult >= 1 && s.mult <= 5)) return 'Martingale must be between 1 and 5 (1 = off).';
    if (!(s.tp > 0)) return 'Take profit must be greater than 0.';

    if (!Number.isInteger(s.sl) || s.sl < 1 || s.sl > 8) return 'Stop loss must be 1 to 8 losses.';
    return '';
};
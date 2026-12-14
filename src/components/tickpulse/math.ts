export type TContract = 'Under 8' | 'Under 7' | 'Over 1' | 'Over 2' | 'Over 4' | 'Under 5' | 'Even' | 'Odd';
export type TRecoveryChoice = TContract | 'Auto';
export const INITIAL: TContract[] = ['Under 8', 'Under 7', 'Over 1', 'Over 2'];
export const RECOVERY: TContract[] = ['Over 4', 'Under 5', 'Even', 'Odd'];

export const round2 = (v: number) => Math.round(v * 100) / 100;
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);


// Digits that make the contract lose.
export const losingDigits = (c: TContract): number[] => {
    if (c === 'Even') return [1, 3, 5, 7, 9];
    if (c === 'Odd') return [0, 2, 4, 6, 8];
    const b = Number(c.split(' ')[1]);
    return c.startsWith('Over') ? range(0, b) : range(b, 9);
};

export const winProb = (c: TContract) => 1 - losingDigits(c).length / 10;

// Used only when a live quote is missing. 0.82 is the payout measured for Over 4 in your journal.
export const fallbackPayout = (c: TContract) =>
    winProb(c) === 0.5 ? 0.82 : Math.round((0.945 / winProb(c) - 1) * 1000) / 1000;

export const apiName = (c: TContract) =>
    c === 'Even' ? 'DIGITEVEN' : c === 'Odd' ? 'DIGITODD' : c.startsWith('Over') ? 'DIGITOVER' : 'DIGITUNDER';


export const proposalReq = (symbol: string, c: TContract) => ({
    proposal: 1,
    amount: 1,
    basis: 'stake',
    contract_type: apiName(c),
    currency: 'USD',
    duration: 1,
    duration_unit: 't',
    underlying_symbol: symbol,
    ...(c === 'Even' || c === 'Odd' ? {} : { barrier: c.split(' ')[1] }),
});

export const ladder = (stake: number, mult: number, sl: number) => {
    const steps: number[] = [];
    let total = 0;

    let s = stake;
    while (steps.length < 20 && total + s <= sl) {
        steps.push(s);
        total += s;
        s = round2(s * mult);
    }
    return { steps, total: round2(total) };
};

// Recovery steps that end at break-even or better: payout * stake must cover everything lost so far.
export const coverSteps = (payout: number, stake: number, mult: number, sl: number) => {
    let lost = stake;
    let s = round2(stake * mult);
    let n = 0;
    while (lost + s <= sl) {
        if (payout * s - lost < 0) break;

        n++;
        lost = round2(lost + s);
        s = round2(s * mult);
    }
    return n;
};

// Positive = the losing digits appeared LESS than expected in this window.
export const coldZ = (win: number[], losing: number[]) => {
    const n = win.length;
    if (!n) return 0;
    const p = losing.length / 10;
    const actual = win.filter(x => losing.includes(x)).length;
    return (n * p - actual) / Math.sqrt(n * p * (1 - p));
};


export const scoreMarket = (digits: number[], losing: number[]) => {
    if (digits.length < 100) return -Infinity;
    const win = digits.slice(-100);
    const z = coldZ(win, losing);
    const z1000 = coldZ(digits, losing);
    const stable = coldZ(win.slice(0, 50), losing) > 0 && coldZ(win.slice(50), losing) > 0;
    return z + (z1000 > 0 ? 0.5 : 0) + (stable ? 0.5 : 0);
};

export const worstCase = (stake: number, mult: number, losses: number) =>
    mult === 1 ? stake * losses : (stake * (Math.pow(mult, losses) - 1)) / (mult - 1);

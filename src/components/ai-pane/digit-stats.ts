export type TKind = 'overunder' | 'evenodd' | 'differs' | 'matches';

export type TPick = {
    symbol: string;
    contract: string; // e.g. "Under 8"
    recovery?: string; // e.g. "Under 6"
    recoveryWin?: number;
    kind: TKind;
    digit?: number;
    losing: number[]; // digits that make this contract lose
    rate: number; // win rate over the last 100 ticks
    base: number; // normal win rate
    z: number; // how cold the losing digits are (last 100)
    z1000: number; // same, over 1000 ticks

    stable: boolean; // cold in both halves of the 100 window
    score: number;
    label: string;
    n: number;
    counts100: number[];
    last: number;
    entry: string;
    ready: boolean;
    history: number[];
};

export const WINDOW = 100;

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const count = (d: number[]) => {
    const c: number[] = Array(10).fill(0);

    d.forEach(x => c[x]++);
    return c;
};

// Positive = the losing digits appeared LESS than expected (good for the contract).
export const coldZ = (win: number[], losing: number[]) => {
    const n = win.length;
    const p = losing.length / 10;
    const actual = win.filter(x => losing.includes(x)).length;
    return (n * p - actual) / Math.sqrt(n * p * (1 - p));
};

export const entryReady = (kind: TKind, losing: number[], digit: number | undefined, win: number[]) => {
    if (kind === 'differs') return !win.slice(-20).includes(digit as number);
    if (kind === 'matches') {
        const recent = win.slice(-30).filter(x => x === digit).length / 30;

        const earlier = win.slice(0, -30).filter(x => x === digit).length / (win.length - 30);
        return recent > earlier;
    }
    return !losing.includes(win[win.length - 1]);
};

const entryText = (kind: TKind, digit?: number) =>
    kind === 'differs'
        ? `Enter when ${digit} has not appeared in the last 20 ticks`
        : kind === 'matches'
          ? `Enter when ${digit} is rising (last 30 ticks above the earlier 70)`
          : 'Enter when the last tick was a winning digit';

const label = (z: number) =>
    z <= -2 ? 'Unfavourable' : z < 2 ? 'Noise' : z < 3 ? 'Weak signal' : 'Strong (may still be chance)';


type TCand = { contract: string; losing: number[]; digit?: number; recovery?: string; recoveryWin?: number };

const candidates = (kind: TKind): TCand[] => {
    const out: TCand[] = [];
    if (kind === 'overunder') {
        for (let b = 0; b <= 4; b++) {
            const rb = b + 2;
            const rw = (9 - rb) / 10;
            out.push({ contract: `Over ${b}`, losing: range(0, b), ...(rw >= 0.4 ? { recovery: `Over ${rb}`, recoveryWin: rw } : {}) });
        }
        for (let b = 5; b <= 9; b++) {
            const rb = b - 2;
            const rw = rb / 10;
            out.push({ contract: `Under ${b}`, losing: range(b, 9), ...(rw >= 0.4 ? { recovery: `Under ${rb}`, recoveryWin: rw } : {}) });
        }
    } else if (kind === 'evenodd') {

        out.push({ contract: 'Even', losing: [1, 3, 5, 7, 9] }, { contract: 'Odd', losing: [0, 2, 4, 6, 8] });
    } else {
        for (let x = 0; x <= 9; x++) {
            out.push(
                kind === 'differs'
                    ? { contract: `Differs ${x}`, losing: [x], digit: x }
                    : { contract: `Matches ${x}`, losing: range(0, 9).filter(y => y !== x), digit: x }
            );
        }
    }
    return out;
};

const scan = (all: Record<string, number[]>, kind: TKind): TPick[] => {
    const out: TPick[] = [];
    for (const [symbol, d] of Object.entries(all)) {

        if (d.length < WINDOW) continue;
        const win = d.slice(-WINDOW);
        let best: TPick | null = null;
        for (const c of candidates(kind)) {
            const z = coldZ(win, c.losing);
            const z1000 = coldZ(d, c.losing);
            const stable = coldZ(win.slice(0, 50), c.losing) > 0 && coldZ(win.slice(50), c.losing) > 0;
            const score = z + (z1000 > 0 ? 0.5 : 0) + (stable ? 0.5 : 0);
            if (best && score <= best.score) continue;
            const lost = win.filter(x => c.losing.includes(x)).length;
            best = {
                symbol,
                contract: c.contract,
                recovery: c.recovery,
                recoveryWin: c.recoveryWin,
                kind,

                digit: c.digit,
                losing: c.losing,
                rate: 1 - lost / win.length,
                base: 1 - c.losing.length / 10,
                z,
                z1000,
                stable,
                score,
                label: label(z),
                n: win.length,
                counts100: count(win),
                last: win[win.length - 1],
                entry: entryText(kind, c.digit),
                ready: entryReady(kind, c.losing, c.digit, win),
                history: d,
            };

        }
        if (best) out.push(best);
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 3);
};

export const scanOverUnder = (all: Record<string, number[]>) => scan(all, 'overunder');
export const scanEvenOdd = (all: Record<string, number[]>) => scan(all, 'evenodd');
export const scanMatchesDiffers = (all: Record<string, number[]>) => scan(all, 'differs').concat(scan(all, 'matches')).sort((a, b) => b.score - a.score).slice(0, 3);

export type TSeries = { digits: number[]; times: number[]; prices: number[]; pip: number };
export type TParity = 'even' | 'odd';
export type TRun = { len: number; at: number; idx: number };
export type TStreak = {
    n: number;
    even: TRun;
    odd: TRun;
    top: TRun & { parity: TParity };
    now: { len: number; parity: TParity };
    runs: Record<number, number>; // maximal runs by exact length
};

/** 00:00 GMT of the current day, as an epoch in seconds. */
export const dayStartEpoch = () => {
    const d = new Date();
    return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000);
};

const par = (d: number): TParity => (d % 2 === 0 ? 'even' : 'odd');

export const analyse = ({ digits, times }: Pick<TSeries, 'digits' | 'times'>): TStreak => {
    const n = digits.length;
    const out: TStreak = {
        n,
        even: { len: 0, at: 0, idx: 0 },
        odd: { len: 0, at: 0, idx: 0 },
        top: { len: 0, at: 0, idx: 0, parity: 'even' },
        now: { len: 0, parity: 'even' },
        runs: {},
    };
    if (!n) return out;
    let start = 0;
    for (let i = 1; i <= n; i++) {
        if (i === n || par(digits[i]) !== par(digits[start])) {
            const len = i - start;
            const p = par(digits[start]);
            out.runs[len] = (out.runs[len] ?? 0) + 1;
            if (len > out[p].len) out[p] = { len, at: times[start], idx: start };
            if (i === n) out.now = { len, parity: p };
            start = i;
        }
    }
    out.top = out.odd.len > out.even.len ? { ...out.odd, parity: 'odd' } : { ...out.even, parity: 'even' };
    return out;
};

/** How many runs of at least this length happened. */
export const atLeast = (runs: Record<number, number>, len: number) =>
    Object.entries(runs).reduce((s, [l, c]) => (Number(l) >= len ? s + c : s), 0);

/** Expected runs of at least this length if digits were purely random: ticks / 2^length. */
export const expected = (n: number, len: number) => n / Math.pow(2, len);

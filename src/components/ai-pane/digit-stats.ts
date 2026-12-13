export type TPick = {
    symbol: string;
    contract: string; // e.g. "Under 8", "Even", "Differs 3"
    recovery?: string;
    rate: number;
    base: number;
    z: number;
    label: string;
    n: number;
};

const zScore = (p: number, p0: number, n: number) => (p - p0) / Math.sqrt((p0 * (1 - p0)) / n);

const label = (z: number) => {
    const a = Math.abs(z);
    if (a < 2) return 'Noise';

    if (a < 3) return 'Weak signal';
    return 'Strong (may still be chance)';
};

const make = (symbol: string, contract: string, wins: number, n: number, base: number, recovery?: string): TPick => {
    const rate = wins / n;
    const z = zScore(rate, base, n);
    return { symbol, contract, recovery, rate, base, z, label: label(z), n };
};

const top = (picks: TPick[]) => picks.sort((a, b) => b.z - a.z).slice(0, 3);

export function scanOverUnder(all: Record<string, number[]>): TPick[] {
    const out: TPick[] = [];
    for (const [s, d] of Object.entries(all)) {
        for (let b = 1; b <= 8; b++) {

            const over = make(s, `Over ${b}`, d.filter(x => x > b).length, d.length, (9 - b) / 10);
            const under = make(s, `Under ${b}`, d.filter(x => x < b).length, d.length, b / 10, b > 2 ? `Under ${b - 2}` : undefined);
            [over, under].forEach(p => p.base >= 0.5 && out.push(p)); // only contracts with 50%+ normal win rate
        }
    }
    return top(out);
}

export function scanEvenOdd(all: Record<string, number[]>): TPick[] {
    const out: TPick[] = [];
    for (const [s, d] of Object.entries(all)) {
        const even = d.filter(x => x % 2 === 0).length;
        out.push(make(s, 'Even', even, d.length, 0.5), make(s, 'Odd', d.length - even, d.length, 0.5));
    }
    return top(out);
}


export function scanMatchesDiffers(all: Record<string, number[]>): TPick[] {
    const out: TPick[] = [];
    for (const [s, d] of Object.entries(all)) {
        const c: number[] = Array(10).fill(0);
        d.forEach(x => c[x]++);
        const red = c.indexOf(Math.min(...c));
        const green = c.indexOf(Math.max(...c));
        out.push(make(s, `Differs ${red}`, d.length - c[red], d.length, 0.9));
        out.push(make(s, `Matches ${green}`, c[green], d.length, 0.1));
    }
    return top(out);
}
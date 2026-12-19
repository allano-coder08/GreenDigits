import { useState } from 'react';
import { fetchDigits, TDigits } from '@/components/ai-pane/digit-feed';
import { coldZ } from '@/components/ai-pane/digit-stats';

export type TKind = 'evenodd' | 'overunder';
const SIDES = {
    evenodd: [
        { name: 'Even', losing: [1, 3, 5, 7, 9] },
        { name: 'Odd', losing: [0, 2, 4, 6, 8] },
    ],
    overunder: [
        { name: 'Over 4', losing: [0, 1, 2, 3, 4] },
        { name: 'Under 5', losing: [5, 6, 7, 8, 9] },
    ],
};

export const analyse = (d: number[], kind: TKind) => {
    if (d.length < 100) return null;
    const win = d.slice(-100);
    const best = SIDES[kind].map(s => ({ ...s, z: coldZ(win, s.losing) })).sort((a, b) => b.z - a.z)[0];
    const last = win[win.length - 1];
    let streak = 1;
    for (let i = win.length - 2; i >= 0 && win[i] % 2 === last % 2; i--) streak++;
    const checks = [
        best.z >= 1,
        coldZ(d, best.losing) > 0,
        coldZ(win.slice(0, 50), best.losing) > 0 && coldZ(win.slice(50), best.losing) > 0,
        !best.losing.includes(last),
    ];
    return { side: best.name, z: best.z, checks, agree: checks.filter(Boolean).length, last, streak, parity: last % 2 ? 'odd' : 'even' };
};

export const useScan = () => {
    const [data, setData] = useState<TDigits | null>(null);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [at, setAt] = useState('');
    const run = async () => {
        setBusy(true);
        setErr('');
        try {
            setData(await fetchDigits(''));
            setAt(new Date().toLocaleTimeString());
        } catch (e) {
            setErr((e as Error).message);
        } finally {
            setBusy(false);
        }
    };
    return { data, busy, err, at, run };
};

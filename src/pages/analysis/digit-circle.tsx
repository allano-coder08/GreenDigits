import classNames from 'classnames';

export type TRank = 'high' | 'second' | 'low2' | 'low' | null;

/** Which digits get a coloured arc: highest (green), 2nd highest (blue), 2nd lowest (orange), lowest (red). */
export const rankDigits = (pct: number[], total: number): TRank[] => {
    const ranks: TRank[] = Array(10).fill(null);
    if (!total) return ranks;
    const order = pct.map((p, d) => ({ p, d })).sort((a, b) => b.p - a.p || a.d - b.d);
    ranks[order[0].d] = 'high';
    ranks[order[1].d] = 'second';
    ranks[order[8].d] = 'low2';
    ranks[order[9].d] = 'low';
    return ranks;
};

type TProps = { digit: number; pct: number; rank: TRank; is_current: boolean };

/** One digit circle. Shared by the Normal tool and the Dcircles tool so both look identical. */
const DigitCircle = ({ digit, pct, rank, is_current }: TProps) => (
    <div className={classNames('gd-dc', { 'is-current': is_current })}>
        <div className='gd-dc__disc'>
            <b>{digit}</b>
            <span>{pct.toFixed(2)}%</span>
        </div>
        <svg className='gd-dc__ring' viewBox='0 0 100 100' aria-hidden='true'>
            <circle cx='50' cy='50' r='47' className='gd-dc__base' />
            {rank && <path d='M 87.68 76.38 A 46 46 0 0 1 12.32 76.38' className={`gd-dc__arc gd-dc__arc--${rank}`} />}
        </svg>
        {is_current && <i className='gd-dc__marker' aria-label='Last digit' />}
    </div>
);

export default DigitCircle;

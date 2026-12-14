const COLORS: Record<string, string> = {
    green: '#1fb36b',
    blue: '#3b82f6',
    yellow: '#f5b301',
    red: '#e5484d',
    grey: '#c4c9da',
};

export const rankColors = (counts: number[]) => {
    const order = counts.map((c, i) => ({ c, i })).sort((a, b) => b.c - a.c || a.i - b.i);
    const col: string[] = Array(10).fill('grey');
    col[order[0].i] = 'green';
    col[order[1].i] = 'blue';
    col[order[8].i] = 'yellow';
    col[order[9].i] = 'red';
    return col;
};

type TProps = { counts: number[]; last: number; losing: number[] };

const DigitBars = ({ counts, last, losing }: TProps) => {
    const total = counts.reduce((a, b) => a + b, 0);
    const expected = total / 10;
    const max = Math.max(...counts, expected * 1.5);
    const col = rankColors(counts);

    return (
        <div className='gd-bars'>
            <i className='gd-bars__expected' style={{ bottom: `calc(${(expected / max) * 100}% * 0.7 + 1.8rem)` }} />
            {counts.map((c, d) => (
                <div key={d} className={`gd-bars__col ${d === last ? 'is-last' : ''}`}>
                    <span>{c}</span>
                    <b style={{ height: `${(c / max) * 100}%`, background: COLORS[col[d]] }} />
                    <em className={losing.includes(d) ? 'is-losing' : ''}>{d}</em>
                </div>
            ))}
        </div>
    );
};

export default DigitBars;

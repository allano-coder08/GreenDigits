import { COMING_SOON, TComingSoonKey } from './config';
import './coming-soon.scss';

type TProps = { name: TComingSoonKey; onBack: () => void };

const ComingSoon = ({ name, onBack }: TProps) => {
    const c = COMING_SOON[name];
    return (
        <div className='gd-soon'>
            <div className='gd-soon__card'>
                <span className='gd-soon__icon'>
                    <svg viewBox='0 0 24 24' width='1em' height='1em' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                        <path d={c.icon} />
                    </svg>
                </span>
                <span className='gd-soon__pill'>Coming soon</span>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
                <ul>
                    {c.points.map(p => (
                        <li key={p}>{p}</li>
                    ))}
                </ul>
                <div className='gd-soon__bar' aria-hidden='true'>
                    <span />
                </div>
                <button onClick={onBack}>Back to Dashboard</button>
            </div>
        </div>
    );
};

export default ComingSoon;

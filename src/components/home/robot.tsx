import { TTick } from '@/components/market-feed';
import { buildPath, downsample } from './charts';

type TRobotProps = { ticks: TTick[]; up: boolean };

/** Original mascot illustration. The chart on its chest follows the live market and flips green <-> red. */
const Robot = ({ ticks, up }: TRobotProps) => {
    const recent = downsample(ticks.slice(-40), 22);
    const chest = buildPath(recent, 100, 46, 6);
    const left = buildPath(downsample(ticks.slice(-120), 14), 96, 44, 6);

    return (
        <svg className={`gd-robot ${up ? 'is-up' : 'is-down'}`} viewBox='0 0 380 330' role='img' aria-label='Trading robot watching the market'>
            <defs>
                <linearGradient id='gdr-body' x1='0' x2='0' y1='0' y2='1'>
                    <stop offset='0' stopColor='#f3f6ff' />
                    <stop offset='1' stopColor='#b9c6ee' />
                </linearGradient>
                <linearGradient id='gdr-visor' x1='0' x2='1'>
                    <stop offset='0' stopColor='#10163a' />
                    <stop offset='1' stopColor='#1a2257' />
                </linearGradient>
                <radialGradient id='gdr-glow' cx='50%' cy='50%' r='50%'>
                    <stop offset='0' stopColor='#6d7bff' stopOpacity='0.55' />
                    <stop offset='1' stopColor='#6d7bff' stopOpacity='0' />
                </radialGradient>
            </defs>

            <ellipse className='gd-robot__glow' cx='190' cy='292' rx='150' ry='30' fill='url(#gdr-glow)' />

            {/* platform */}
            <rect x='92' y='262' width='196' height='26' rx='8' fill='#0d1330' stroke='#e8edff' strokeWidth='2.5' />
            <rect x='100' y='266' width='180' height='5' rx='2.5' fill='#3040a8' opacity='0.6' />

            {/* bars on platform */}
            <g className='gd-robot__bars'>
                <rect x='104' y='236' width='13' height='26' rx='3' fill='#f3f6ff' />
                <rect x='122' y='222' width='13' height='40' rx='3' fill='#f3f6ff' />
                <rect x='140' y='246' width='13' height='16' rx='3' fill='#f3f6ff' />
            </g>

            {/* floating cards */}
            <g className='gd-robot__float gd-robot__float--a'>
                <rect x='14' y='84' width='116' height='84' rx='10' fill='#141c4d' stroke='#9fb0f0' strokeWidth='2' />
                <rect x='26' y='96' width='30' height='5' rx='2.5' fill='#9fb0f0' />
                <g transform='translate(24 108)'>
                    <path className='gd-robot__line' d={left.line} fill='none' strokeWidth='3' strokeLinecap='round' strokeLinejoin='round' />
                </g>
            </g>
            <g className='gd-robot__float gd-robot__float--b'>
                <rect x='252' y='50' width='86' height='72' rx='10' fill='#141c4d' stroke='#9fb0f0' strokeWidth='2' />
                <rect x='266' y='92' width='11' height='18' rx='2' fill='#c9d4ff' />
                <rect x='283' y='76' width='11' height='34' rx='2' fill='#c9d4ff' />
                <rect x='300' y='64' width='11' height='46' rx='2' fill='#c9d4ff' />
                <rect x='317' y='84' width='11' height='26' rx='2' fill='#c9d4ff' />
            </g>

            {/* robot */}
            <g className='gd-robot__body'>
                <line x1='190' y1='38' x2='190' y2='62' stroke='#c9d4ff' strokeWidth='4' strokeLinecap='round' />
                <circle className='gd-robot__antenna' cx='190' cy='32' r='8' fill='#dbe3ff' />

                {/* head */}
                <rect x='122' y='60' width='136' height='96' rx='44' fill='url(#gdr-body)' />
                <rect x='108' y='92' width='16' height='34' rx='8' fill='#f3f6ff' />
                <rect x='256' y='92' width='16' height='34' rx='8' fill='#f3f6ff' />
                <rect x='138' y='76' width='104' height='64' rx='32' fill='url(#gdr-visor)' />
                <ellipse className='gd-robot__eye' cx='170' cy='108' rx='9' ry='11' fill='#fff' />
                <ellipse className='gd-robot__eye' cx='210' cy='108' rx='9' ry='11' fill='#fff' />

                {/* torso */}
                <rect x='164' y='152' width='52' height='12' rx='6' fill='#8c9bd6' />
                <rect x='128' y='160' width='124' height='104' rx='36' fill='url(#gdr-body)' />
                <rect x='108' y='174' width='26' height='54' rx='13' fill='#f3f6ff' />
                <rect x='246' y='174' width='26' height='54' rx='13' fill='#f3f6ff' />

                {/* chest screen */}
                <rect x='142' y='176' width='96' height='66' rx='14' fill='#0b1030' stroke='#e8edff' strokeWidth='3' />
                <g transform='translate(140 187)'>
                    <path className='gd-robot__area' d={chest.area} />
                    <path className='gd-robot__line gd-robot__line--chest' d={chest.line} fill='none' strokeWidth='3.2' strokeLinecap='round' strokeLinejoin='round' />
                </g>
            </g>
        </svg>
    );
};

export default Robot;

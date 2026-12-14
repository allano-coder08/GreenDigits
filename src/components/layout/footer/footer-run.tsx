import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import TradeAnimation from '@/components/trade-animation';
import './footer-run.scss';

const KEY = 'gd_execution_mode';

/** True unless the user switched Execution to NORMAL. FAST is the default. */
export const isFastExecution = (): boolean => {
    try {
        return localStorage.getItem(KEY) !== 'normal';
    } catch {
        return true;
    }
};

// Engine code can read this without importing React: window.__gdFastExecution
const publish = (fast: boolean) => {
    (window as unknown as { __gdFastExecution?: boolean }).__gdFastExecution = fast;
    window.dispatchEvent(new CustomEvent('gd:execution', { detail: { fast } }));
};

const FooterRun = observer(() => {
    const [fast, setFast] = useState(isFastExecution);

    useEffect(() => {
        publish(fast);
    }, [fast]);

    const toggle = () => {
        const next = !fast;
        setFast(next);
        try {
            localStorage.setItem(KEY, next ? 'fast' : 'normal');
        } catch {
            /* storage blocked: the choice just lasts for this visit */
        }
    };

    return (
        <div className='gd-run'>
            <div className='gd-run__button toolbar__section' data-testid='dt_run_strategy'>
                <TradeAnimation className='toolbar__animation' />
            </div>
            <div className={`gd-run__exec ${fast ? 'is-fast' : ''}`}>
                <span className='gd-run__exec-text'>
                    <small>Execution</small>
                    <strong>{fast ? 'FAST' : 'NORMAL'}</strong>
                </span>
                <button
                    type='button'
                    role='switch'
                    aria-checked={fast}
                    aria-label='Fast execution'
                    className='gd-run__switch'
                    onClick={toggle}
                >
                    <i />
                </button>
            </div>
        </div>
    );
});

export default FooterRun;

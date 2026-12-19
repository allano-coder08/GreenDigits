import React from 'react';
import { observer } from 'mobx-react-lite';
import { DBOT_TABS } from '@/constants/bot-contents';
import { save_types } from '@/external/bot-skeleton/constants/save-type';
import { useStore } from '@/hooks/useStore';
import differs from './bots/differs-safe.xml';
import evenodd3 from './bots/even-odd-3streak.xml';
import '../free-bots/free-bots.scss';

const PREMIUM_BOTS = [
    { id: 'differs-safe', name: 'Differs Safe', xml: differs, description: 'Digit Differs on Volatility 100 (1s). Flat stake, take profit, stop loss and a 3-losses-in-a-row stop.' },
    { id: 'even-odd-3streak', name: 'Even Odd 3-Streak', xml: evenodd3, description: 'Waits for 3 same-parity digits, trades the opposite, recovers with a stake multiplier, then waits for a fresh streak.' },
];

const waitForWorkspace = async (timeout = 20000) => {
    const t = Date.now();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    while (!(window as any).Blockly?.derivWorkspace) {
        if (Date.now() - t > timeout) return false;
        await new Promise(r => setTimeout(r, 250));
    }
    await new Promise(r => setTimeout(r, 300));
    return true;
};

const PremiumBots = observer(() => {
    const { dashboard, load_modal } = useStore();
    const [busy, setBusy] = React.useState('');
    const [error, setError] = React.useState('');
    const load = async (bot: (typeof PREMIUM_BOTS)[number]) => {
        if (busy) return;
        setError('');
        setBusy(bot.id);
        try {
            dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
            if (!(await waitForWorkspace())) throw new Error('workspace');
            await load_modal.loadStrategyToBuilder({ id: `premium-${bot.id}`, name: bot.name, xml: bot.xml, save_type: save_types.UNSAVED, timestamp: Date.now() });
        } catch {
            setError('Could not load this bot. Open the Bot Builder once, then try again.');
        } finally {
            setBusy('');
        }
    };
    return (
        <div className='free-bots'>
            {error && <div className='free-bots__error' role='alert'>{error}</div>}
            <div className='free-bots__grid'>
                {PREMIUM_BOTS.map(bot => (
                    <article key={bot.id} className='free-bots__card'>
                        <header className='free-bots__card-head'>
                            <div className='free-bots__titles'>
                                <span className='free-bots__label'>PREMIUM BOT</span>
                                <h3>{bot.name}</h3>
                            </div>
                            <span className='free-bots__badge'>PREMIUM</span>
                        </header>
                        <p className='free-bots__desc'>{bot.description}</p>
                        <button type='button' className='free-bots__load' disabled={Boolean(busy)} onClick={() => load(bot)}>
                            <span>{busy === bot.id ? 'LOADING…' : 'LOAD BOT'}</span>
                        </button>
                    </article>
                ))}
            </div>
        </div>
    );
});

export default PremiumBots;

import React from 'react';
import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import { DBOT_TABS } from '@/constants/bot-contents';
import { save_types } from '@/external/bot-skeleton/constants/save-type';
import { useStore } from '@/hooks/useStore';
import { localize } from '@deriv-com/translations';
import { FREE_BOTS, STORE_BOTS, type TFreeBot } from './bots';
import './free-bots.scss';

type TSection = 'free' | 'store';

/** Waits until the Bot Builder workspace exists (it is created the first time the tab opens). */
const waitForWorkspace = async (isLoading: () => boolean, timeout = 20000) => {
    const started = Date.now();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    while (!(window as any).Blockly?.derivWorkspace || isLoading()) {
        if (Date.now() - started > timeout) return false;
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    await new Promise(resolve => setTimeout(resolve, 300));
    return true;
};

const PinIcon = () => (
    <svg viewBox='0 0 24 24' width='24' height='24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d='M9 4h6M10 4v6l-3 4h10l-3-4V4M12 14v6' />
    </svg>
);

const StarIcon = () => (
    <svg viewBox='0 0 24 24' width='22' height='22' fill='currentColor' aria-hidden='true'>
        <path d='m12 2.5 2.94 5.96 6.56.95-4.75 4.63 1.12 6.53L12 17.5l-5.87 3.07 1.12-6.53L2.5 9.41l6.56-.95z' />
    </svg>
);

const DownloadIcon = () => (
    <svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d='M12 4v11M7.5 11 12 15.5 16.5 11M5 19h14' />
    </svg>
);

const FreeBots = observer(() => {
    const { dashboard, load_modal, blockly_store } = useStore();
    const [section, setSection] = React.useState<TSection>('free');
    const [loading_id, setLoadingId] = React.useState<string | null>(null);
    const [error, setError] = React.useState('');

    const bots = section === 'free' ? FREE_BOTS : STORE_BOTS;

    const loadBot = async (bot: TFreeBot) => {
        if (loading_id) return;
        setError('');
        setLoadingId(bot.id);
        try {
            dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
            const ready = await waitForWorkspace(() => Boolean(blockly_store?.is_loading));
            if (!ready) throw new Error('Bot Builder workspace is not ready');
            await load_modal.loadStrategyToBuilder({
                id: `free-bot-${bot.id}`,
                name: bot.name,
                xml: bot.xml,
                save_type: save_types.UNSAVED,
                timestamp: Date.now(),
            });
        } catch (e) {
            // eslint-disable-next-line no-console
            console.error('[FreeBots] Could not load bot:', e);
            setError(localize('Could not load this bot. Open the Bot Builder once, then try again.'));
        } finally {
            setLoadingId(null);
        }
    };

    return (
        <div className='free-bots'>
            <div className='free-bots__switch' role='tablist'>
                <button
                    type='button'
                    role='tab'
                    aria-selected={section === 'free'}
                    className={classNames({ 'is-active': section === 'free' })}
                    onClick={() => setSection('free')}
                >
                    {localize('Free Bots')}
                </button>
                <button
                    type='button'
                    role='tab'
                    aria-selected={section === 'store'}
                    className={classNames({ 'is-active': section === 'store' })}
                    onClick={() => setSection('store')}
                >
                    {localize('Bots Store')}
                </button>
            </div>

            {error && (
                <div className='free-bots__error' role='alert'>
                    {error}
                </div>
            )}

            <div className='free-bots__grid'>
                {bots.map(bot => (
                    <article key={bot.id} className='free-bots__card'>
                        <header className='free-bots__card-head'>
                            <span className='free-bots__pin'>
                                <PinIcon />
                            </span>
                            <div className='free-bots__titles'>
                                <span className='free-bots__label'>{bot.label}</span>
                                <h3>{bot.name}</h3>
                            </div>
                            <span className='free-bots__badge'>{bot.badge}</span>
                        </header>

                        <p className='free-bots__desc'>
                            <span className='free-bots__star'>
                                <StarIcon />
                            </span>
                            {bot.description}
                        </p>

                        <button
                            type='button'
                            className='free-bots__load'
                            disabled={Boolean(loading_id)}
                            onClick={() => loadBot(bot)}
                        >
                            <span>{loading_id === bot.id ? localize('LOADING…') : localize('LOAD BOT')}</span>
                            <span className='free-bots__load-icon'>
                                <DownloadIcon />
                            </span>
                        </button>
                    </article>
                ))}

                {!bots.length && (
                    <p className='free-bots__empty'>{localize('No bots here yet. New bots will appear in this section.')}</p>
                )}
            </div>
        </div>
    );
});

export default FreeBots;

import { useEffect } from 'react';
import type { TBotConfig } from '@/components/ai-pane/load-bot';
import { DBOT_TABS } from '@/constants/bot-contents';
import { save_types } from '@/external/bot-skeleton/constants/save-type';
import { useStore } from '@/hooks/useStore';
import { buildStrategyXml } from './strategy-xml';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Listens for the scanner's "gd-load-strategy" event, opens the Bot Builder so every block is visible,
 * loads the generated bot, shows the Run panel (Summary / Transactions / Journal) and optionally presses Run.
 */
export const useStrategyLoader = () => {
    const { dashboard, load_modal, run_panel, blockly_store } = useStore();
    useEffect(() => {
        let busy = false;
        const onLoad = async (e: Event) => {
            if (busy) return;
            busy = true;
            const { config, run } = (e as CustomEvent<{ config: TBotConfig; run: boolean }>).detail;
            try {
                dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
                const t = Date.now();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                while (!(window as any).Blockly?.derivWorkspace || blockly_store?.is_loading) {
                    if (Date.now() - t > 20000) throw new Error('Bot Builder workspace is not ready');
                    await wait(250);
                }
                await wait(300);
                const name = `Scan ${config.symbol} ${config.contractType.replace('DIGIT', '')}${config.barrier ?? ''}`;
                await load_modal.loadStrategyToBuilder({ id: `scan-${Date.now()}`, name, xml: buildStrategyXml(config), save_type: save_types.UNSAVED, timestamp: Date.now() });
                run_panel.setActiveTabIndex(0);
                run_panel.toggleDrawer(true);
                if (run) {
                    await wait(600);
                    await run_panel.onRunButtonClick();
                }
            } catch (err) {
                // eslint-disable-next-line no-console
                console.error('[Scanner] Could not load the bot:', err);
            } finally {
                busy = false;
            }
        };
        window.addEventListener('gd-load-strategy', onLoad);
        return () => window.removeEventListener('gd-load-strategy', onLoad);
    }, [dashboard, load_modal, run_panel, blockly_store]);
};

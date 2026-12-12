import market_destroyer from './bots/market-destroyer.xml';
import even_odd_recovery from './bots/even-odd-recovery.xml';

export type TFreeBot = {
    /** unique, no spaces */
    id: string;
    name: string;
    description: string;
    /** small label above the name, e.g. "FREE BOT" or "PREMIUM BOT" */
    label: string;
    /** pill in the top-right corner, e.g. "FREE" or "PREMIUM" */
    badge: string;
    /** the bot's XML (import it from ./bots/<file>.xml) */
    xml: string;
};

// ---------------------------------------------------------------------------
// HOW TO ADD ANOTHER BOT
//   1. Put its XML file in  src/pages/free-bots/bots/
//   2. Import it at the top:   import my_bot from './bots/my-bot.xml';
//   3. Add an entry to FREE_BOTS below.
// ---------------------------------------------------------------------------
export const FREE_BOTS: TFreeBot[] = [
    {
        id: 'market-destroyer',
        name: 'Market Destroyer',
        description: 'Digits Over/Under bot for Volatility 100 with Martingale staking, take profit and stop loss.',
        label: 'FREE BOT',
        badge: 'FREE',
        xml: market_destroyer,
    },
    {
        id: 'even-odd-recovery',
        name: 'Even Odd Recovery',
        description: 'Digits Even/Odd bot for Volatility 100 (1s): waits for 2 same digits in a row, trades the opposite, doubles the stake after a loss, and stops on a win.',
        label: 'FREE BOT',
        badge: 'FREE',
        xml: even_odd_recovery,
    },
];

// Bots shown under the "Bots Store" sub-tab (same fields as above)
export const STORE_BOTS: TFreeBot[] = [];

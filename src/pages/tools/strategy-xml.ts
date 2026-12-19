import type { TBotConfig } from '@/components/ai-pane/load-bot';

const VARS = ['Stake', 'Initial Stake', 'Martingale', 'Take Profit', 'Max Losses', 'Loss Count', 'Prediction', 'In Recovery', 'Init Barrier', 'Rec Barrier'];
const vid = (n: string) => `gv_${VARS.indexOf(n)}`;
let n = 0;
const id = () => `gs${++n}`;

const num = (v: number) => `<block type="math_number" id="${id()}"><field name="NUM">${v}</field></block>`;
const get = (name: string) => `<block type="variables_get" id="${id()}"><field name="VAR" id="${vid(name)}">${name}</field></block>`;
const set = (name: string, value: string, next = '') =>
    `<block type="variables_set" id="${id()}"><field name="VAR" id="${vid(name)}">${name}</field><value name="VALUE">${value}</value>${next ? `<next>${next}</next>` : ''}</block>`;
const chain = (steps: [string, string][]) => steps.reduceRight((acc, [name, value]) => set(name, value, acc), '');
const cmp = (op: string, a: string, b: string) => `<block type="logic_compare" id="${id()}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;
const math = (op: string, a: string, b: string) => `<block type="math_arithmetic" id="${id()}"><field name="OP">${op}</field><value name="A">${a}</value><value name="B">${b}</value></block>`;
const round2 = (x: string) => math('DIVIDE', `<block type="math_round" id="${id()}"><field name="OP">ROUND</field><value name="NUM">${math('MULTIPLY', x, num(100))}</value></block>`, num(100));
const print = (t: string) => `<block type="text_print" id="${id()}"><value name="TEXT"><shadow type="text" id="${id()}"><field name="TEXT">${t}</field></shadow></value></block>`;
const purchase = (t: string) => `<block type="purchase" id="${id()}"><field name="PURCHASE_LIST">${t}</field></block>`;

const KIND: Record<string, { trade: string; pair: string; pred: boolean }> = {
    DIGITOVER: { trade: 'overunder', pair: 'both', pred: true },
    DIGITUNDER: { trade: 'overunder', pair: 'both', pred: true },
    DIGITEVEN: { trade: 'evenodd', pair: 'both', pred: false },
    DIGITODD: { trade: 'evenodd', pair: 'both', pred: false },
    DIGITMATCH: { trade: 'matchesdiffers', pair: 'both', pred: true },
    DIGITDIFF: { trade: 'matchesdiffers', pair: 'both', pred: true },
};

/** Builds a readable Deriv Bot (Blockly) strategy from a scanner pick, so every block is visible in the Bot Builder. */
export const buildStrategyXml = (c: TBotConfig): string => {
    n = 0;
    const k = KIND[c.contractType];
    const rec = c.recovery;
    const setPred = (v: string) => (k.pred ? [['Prediction', v] as [string, string]] : []);
    const buy = (type: string, barrier: string) => {
        const steps = setPred(barrier);
        const p = purchase(type);
        return steps.length ? set('Prediction', barrier, p) : p;
    };
    const beforeBody = rec
        ? `<block type="controls_if" id="${id()}"><mutation else="1"></mutation><value name="IF0">${cmp('EQ', get('In Recovery'), num(1))}</value><statement name="DO0">${buy(rec.contractType, get('Rec Barrier'))}</statement><statement name="ELSE">${buy(c.contractType, get('Init Barrier'))}</statement></block>`
        : buy(c.contractType, get('Init Barrier'));

    const init = chain([
        ['Stake', num(c.stake)],
        ['Initial Stake', get('Stake')],
        ['Martingale', num(c.martingale)],
        ['Take Profit', num(c.takeProfit)],
        ['Max Losses', num(c.stopLossCount)],
        ['Loss Count', num(0)],
        ['In Recovery', num(0)],
        ['Init Barrier', num(c.barrier ?? 0)],
        ['Rec Barrier', num(rec?.barrier ?? 0)],
        ['Prediction', num(c.barrier ?? 0)],
    ]);

    const win = chain([['Stake', get('Initial Stake')], ['Loss Count', num(0)], ['In Recovery', num(0)]]);
    const loss = chain([
        ['Loss Count', math('ADD', get('Loss Count'), num(1))],
        ['Stake', round2(math('MULTIPLY', get('Stake'), get('Martingale')))],
        ['In Recovery', num(rec ? 1 : 0)],
    ]);
    const tp = cmp('GTE', `<block type="total_profit" id="${id()}"></block>`, get('Take Profit'));
    const sl = cmp('GTE', get('Loss Count'), get('Max Losses'));
    const stops = `<block type="controls_if" id="${id()}"><mutation elseif="1" else="1"></mutation><value name="IF0">${tp}</value><statement name="DO0">${print('Take profit reached - bot stopped')}</statement><value name="IF1">${sl}</value><statement name="DO1">${print('Max consecutive losses reached - bot stopped')}</statement><statement name="ELSE"><block type="trade_again" id="${id()}"></block></statement></block>`;

    const options = `<block type="trade_definition_tradeoptions" id="${id()}"><mutation xmlns="http://www.w3.org/1999/xhtml" has_first_barrier="false" has_second_barrier="false" has_prediction="${k.pred}"></mutation><field name="DURATIONTYPE_LIST">t</field><value name="DURATION"><shadow type="math_number_positive" id="${id()}"><field name="NUM">1</field></shadow></value><value name="AMOUNT"><shadow type="math_number_positive" id="${id()}"><field name="NUM">1</field></shadow>${get('Stake')}</value>${k.pred ? `<value name="PREDICTION"><shadow type="math_number_positive" id="${id()}"><field name="NUM">0</field></shadow>${get('Prediction')}</value>` : ''}</block>`;

    const def = `<block type="trade_definition" id="${id()}" deletable="false" x="0" y="0"><statement name="TRADE_OPTIONS"><block type="trade_definition_market" id="${id()}" deletable="false" movable="false"><field name="MARKET_LIST">synthetic_index</field><field name="SUBMARKET_LIST">random_index</field><field name="SYMBOL_LIST">${c.symbol}</field><next><block type="trade_definition_tradetype" id="${id()}" deletable="false" movable="false"><field name="TRADETYPECAT_LIST">digits</field><field name="TRADETYPE_LIST">${k.trade}</field><next><block type="trade_definition_contracttype" id="${id()}" deletable="false" movable="false"><field name="TYPE_LIST">${k.pair}</field><next><block type="trade_definition_candleinterval" id="${id()}" deletable="false" movable="false"><field name="CANDLEINTERVAL_LIST">60</field><next><block type="trade_definition_restartbuysell" id="${id()}" deletable="false" movable="false"><field name="TIME_MACHINE_ENABLED">FALSE</field><next><block type="trade_definition_restartonerror" id="${id()}" deletable="false" movable="false"><field name="RESTARTONERROR">TRUE</field></block></next></block></next></block></next></block></next></block></next></block></statement><statement name="INITIALIZATION">${init}</statement><statement name="SUBMARKET">${options}</statement></block>`;
    const before = `<block type="before_purchase" id="${id()}" deletable="false" x="0" y="1300"><statement name="BEFOREPURCHASE_STACK">${beforeBody}</statement></block>`;
    const during = `<block type="during_purchase" id="${id()}" deletable="false" x="0" y="1700"></block>`;
    const after = `<block type="after_purchase" id="${id()}" deletable="false" x="714" y="0"><statement name="AFTERPURCHASE_STACK"><block type="controls_if" id="${id()}"><mutation else="1"></mutation><value name="IF0"><block type="contract_check_result" id="${id()}"><field name="CHECK_RESULT">win</field></block></value><statement name="DO0">${win}</statement><statement name="ELSE">${loss}</statement><next>${stops}</next></block></statement></block>`;

    const variables = VARS.map(v => `<variable id="${vid(v)}">${v}</variable>`).join('');
    return `<xml xmlns="https://developers.google.com/blockly/xml" is_dbot="true" collection="false"><variables>${variables}</variables>${def}${before}${during}${after}</xml>`;
};

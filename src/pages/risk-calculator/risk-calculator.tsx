import { useState } from 'react';
import classNames from 'classnames';
import './risk-calculator.scss';

const CURRENCY = '$';
const STAKE_PERCENT = 2; // stake is 2% of capital
const TAKE_PROFIT_MULTIPLE = 5; // take profit is 5x the stake
const MARTINGALE_LOSSES = 4; // martingale covers 4 losses in a row
const MARTINGALE_MULTIPLIER = 2; // stake doubles after every loss

const parse = (text: string) => {
    const n = Number(text);
    return Number.isFinite(n) && n > 0 ? n : 0;
};

const fmt = (n: number) => n.toFixed(2);

/** Stake sizes lost in a row when the stake is multiplied after each loss: s + s*m + s*m^2 ... */
const martingaleSum = (stake: number, losses: number, multiplier: number) => {
    let total = 0;
    let current = stake;
    for (let i = 0; i < losses; i += 1) {
        total += current;
        current *= multiplier;
    }
    return total;
};

const RiskCalculator = () => {
    const [capital_text, setCapitalText] = useState('100');
    const [use_martingale, setUseMartingale] = useState(true);

    const capital = parse(capital_text);
    const stake = (capital * STAKE_PERCENT) / 100;
    const take_profit = stake * TAKE_PROFIT_MULTIPLE;
    const losses = use_martingale ? MARTINGALE_LOSSES : 1;
    const stop_loss = martingaleSum(stake, losses, MARTINGALE_MULTIPLIER);

    return (
        <div className='gd-risk'>
            <div className='gd-risk__card'>
                <h2>MARTINGALE CALCULATOR</h2>

                <label className='gd-risk__capital'>
                    <span>Initial Capital ({CURRENCY}):</span>
                    <input
                        type='number'
                        min={0}
                        inputMode='decimal'
                        value={capital_text}
                        onChange={e => setCapitalText(e.target.value)}
                    />
                </label>

                <div className='gd-risk__martingale'>
                    <div className='gd-risk__martingale-head'>
                        <span>Use Martingale</span>
                        <button
                            type='button'
                            role='switch'
                            aria-checked={use_martingale}
                            className={classNames('gd-risk__switch', { 'is-on': use_martingale })}
                            onClick={() => setUseMartingale(v => !v)}
                        >
                            <i />
                            <b>{use_martingale ? 'ON' : 'OFF'}</b>
                        </button>
                    </div>
                    <p>
                        {use_martingale
                            ? `The stake doubles after each loss. Stop loss covers ${MARTINGALE_LOSSES} losses in a row.`
                            : 'No martingale: you stake the same amount every trade, so the stop loss is one loss only.'}
                    </p>
                </div>

                <div className='gd-risk__row'>
                    <span>Stake ({STAKE_PERCENT}% of Capital):</span>
                    <strong>{fmt(stake)}</strong>
                </div>
                <div className='gd-risk__row'>
                    <span>Take Profit ({TAKE_PROFIT_MULTIPLE}x Stake):</span>
                    <strong>{fmt(take_profit)}</strong>
                </div>
                <div className='gd-risk__row'>
                    <span>Stop Loss ({use_martingale ? `${MARTINGALE_LOSSES} Losses Sum` : '1 Loss'}):</span>
                    <strong>{fmt(stop_loss)}</strong>
                </div>
            </div>
        </div>
    );
};

export default RiskCalculator;

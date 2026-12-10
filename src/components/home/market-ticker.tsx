import { formatPrice, lastPrice, MARKETS, useMarketFeed } from '@/components/market-feed';

/** Scrolling strip of index prices with up/down arrows. */
const MarketTicker = () => {
    const { series } = useMarketFeed();

    const items = MARKETS.map(m => {
        const ticks = series[m.symbol]?.ticks ?? [];
        const price = lastPrice(series[m.symbol]);
        const prev = ticks.length > 1 ? ticks[ticks.length - 2].p : price;
        const up = price !== null && prev !== null ? price >= prev : true;
        return { ...m, price, up };
    });

    return (
        <div className='gd-ticker' aria-label='Market prices'>
            <div className='gd-ticker__track'>
                {[0, 1].map(copy =>
                    items.map(i => (
                        <span key={`${copy}-${i.symbol}`} className='gd-ticker__item' aria-hidden={copy === 1}>
                            <span className='gd-ticker__label'>{i.short}</span>
                            <span className={`gd-ticker__price ${i.up ? 'is-up' : 'is-down'}`}>{formatPrice(i.price)}</span>
                            <span className={`gd-ticker__arrow ${i.up ? 'is-up' : 'is-down'}`}>{i.up ? '▲' : '▼'}</span>
                        </span>
                    ))
                )}
            </div>
        </div>
    );
};

export default MarketTicker;

import { lazy, Suspense } from 'react';
import type { TComingSoonKey } from '@/components/coming-soon/config';

const PAGES: Partial<Record<TComingSoonKey, React.LazyExoticComponent<React.ComponentType>>> = {
    premium_ai_bots: lazy(() => import('./premium-bots')),
    pulse_scanner: lazy(() => import('./digit-pulse')),
    tickpulse: lazy(() => import('./tickpulse-page')),
    scan_trade: lazy(() => import('./scan-trade')),
    confluence_ai: lazy(() => import('./confluence')),
    hedging: lazy(() => import('./hedging')),
};

const ToolPage = ({ name }: { name: TComingSoonKey }) => {
    const Page = PAGES[name];
    return Page ? (
        <Suspense fallback={null}>
            <Page />
        </Suspense>
    ) : null;
};

export default ToolPage;

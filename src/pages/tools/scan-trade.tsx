import { useEffect, useState } from 'react';
import ScannerPanel from '@/components/ai-pane/scanner-panel';
import type { TAccount } from '@/components/ai-pane/scanner-form';
import { accountInfo, getBalance } from '@/components/tickpulse/broker';
import '@/components/ai-pane/ai-pane.scss';
import Shell, { goTo } from './ui';

const ScanTrade = () => {
    const [acct, setAcct] = useState<TAccount>({ type: 'demo', balance: '-', currency: 'USD' });
    useEffect(() => {
        const refresh = () => {
            const a = accountInfo();
            if (!a.authorized) return;
            getBalance()
                .then(b => setAcct({ type: a.demo ? 'demo' : 'real', balance: b.balance.toFixed(2), currency: b.currency }))
                .catch(() => undefined);
        };
        refresh();
        const id = setInterval(refresh, 5000);
        return () => clearInterval(id);
    }, []);
    return (
        <Shell title='Scan & Trade' sub='Scans all volatility markets for the best setup for your trade type, then loads it with your stake, take profit and stop loss.'>
            <p className={`gdt__acct ${acct.type}`}>
                Account: <strong>{acct.type === 'demo' ? 'DEMO' : 'REAL'}</strong> · {acct.balance} {acct.currency}
            </p>
            <div className='gdt-embed'>
                <section className='gd-ai__panel is-ai'>
                    <ScannerPanel appId='' account={acct} onClose={() => goTo('dashboard')} />
                </section>
            </div>
        </Shell>
    );
};

export default ScanTrade;

import { useState } from 'react';
import { fetchDigits } from './digit-feed';
import { scanEvenOdd, scanMatchesDiffers, scanOverUnder, TPick } from './digit-stats';
import { TSettings } from './risk';
import ScanResult from './scan-result';
import ScannerForm, { TAccount } from './scanner-form';

const DEFAULTS: TSettings = { type: 'over_under', stake: 1, mult: 1, tp: 10, sl: 5 };

type TProps = { onClose: () => void; appId: string; account: TAccount };

const ScannerPanel = ({ onClose, appId, account }: TProps) => {
    const [stage, setStage] = useState<'form' | 'scanning' | 'result'>('form');
    const [settings, setSettings] = useState<TSettings>(DEFAULTS);
    const [progress, setProgress] = useState(0);
    const [picks, setPicks] = useState<TPick[]>([]);

    const [error, setError] = useState('');

    const scan = async () => {
        if (settings.type === 'rise_fall') {
            setError('Rise / Fall is not digit-based, so it is not available in this scan yet.');
            return;
        }
        setStage('scanning');
        setError('');
        setProgress(0);
        try {
            const data = await fetchDigits(appId, (done, total) => setProgress(Math.round((done / total) * 100)));
            const scanners = {
                over_under: scanOverUnder,
                even_odd: scanEvenOdd,
                matches_differs: scanMatchesDiffers,

            } as const;
            setPicks(scanners[settings.type](data));
            setStage('result');
        } catch (e) {
            setError((e as Error).message);
            setStage('form');
        }
    };

    if (stage === 'result') {
        return <ScanResult picks={picks} settings={settings} account={account} onNew={() => setStage('form')} onClose={onClose} />;
    }

    return (
        <ScannerForm
            settings={settings}

            account={account}
            onChange={setSettings}
            onScan={scan}
            onCancel={onClose}
            scanning={stage === 'scanning'}
            progress={progress}
            error={error}
        />
    );
};

export default ScannerPanel;
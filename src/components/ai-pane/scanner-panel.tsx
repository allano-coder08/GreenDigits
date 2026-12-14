import { useState } from 'react';
import { fetchDigits } from './digit-feed';

import { scanEvenOdd, scanMatchesDiffers, scanOverUnder, TPick } from './digit-stats';
import { TSettings } from './risk';
import ScanResult from './scan-result';
import ScannerForm, { TAccount } from './scanner-form';

const DEFAULTS: TSettings = { type: 'over_under', stake: 1, mult: 1, tp: 10, sl: 5 };

type TProps = { onClose: () => void; appId: string; account: TAccount };

const ScannerPanel = ({ onClose, account }: TProps) => {
    const [stage, setStage] = useState<'form' | 'scanning' | 'result'>('form');
    const [settings, setSettings] = useState<TSettings>(DEFAULTS);
    const [progress, setProgress] = useState(0);
    const [picks, setPicks] = useState<TPick[]>([]);
    const [error, setError] = useState('');


    const scan = async () => {
        const scanners = {
            over_under: scanOverUnder,
            even_odd: scanEvenOdd,
            matches_differs: scanMatchesDiffers,
        } as const;
        const fn = scanners[settings.type as keyof typeof scanners];
        if (!fn) return;
        setStage('scanning');
        setError('');
        setProgress(0);
        try {
            const data = await fetchDigits('', (done, total) => setProgress(Math.round((done / total) * 100)));
            setPicks(fn(data));
            setStage('result');
        } catch (e) {

            setError((e as Error).message);
            setStage('form');
        }
    };

    return (
        <>
            <div className='gd-ai__head'>
                <div>
                    <strong>
                        <i className={`gd-ai__dot ${stage === 'scanning' ? 'is-busy' : ''}`} />
                        AI Market Scanner
                    </strong>
                    <span className='gd-ai__sub'>
                        {stage === 'scanning' ? 'Analysing 10 volatility markets...' : 'Digit statistics, not predictions'}
                    </span>

                </div>
                <button className='gd-ai__close' onClick={onClose} aria-label='Close'>
                    ×
                </button>
            </div>

            {stage === 'result' ? (
                <ScanResult picks={picks} settings={settings} account={account} onNew={() => setStage('form')} onClose={onClose} />
            ) : (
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
            )}
        </>
    );
};

export default ScannerPanel;

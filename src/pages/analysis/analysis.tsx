import { useState } from 'react';
import classNames from 'classnames';
import DCirclesTool from './dcircles-tool';
import NormalTool from './normal-tool';
import './analysis.scss';

type TSection = 'normal' | 'dcircles';

const Analysis = () => {
    const [section, setSection] = useState<TSection>('normal');

    return (
        <div className='gd-analysis'>
            <div className='gd-analysis__switch' role='tablist'>
                <button
                    type='button'
                    role='tab'
                    aria-selected={section === 'normal'}
                    className={classNames({ 'is-active': section === 'normal' })}
                    onClick={() => setSection('normal')}
                >
                    Normal tool
                </button>
                <button
                    type='button'
                    role='tab'
                    aria-selected={section === 'dcircles'}
                    className={classNames({ 'is-active': section === 'dcircles' })}
                    onClick={() => setSection('dcircles')}
                >
                    Dcircles
                </button>
            </div>
            {section === 'normal' ? <NormalTool /> : <DCirclesTool />}
        </div>
    );
};

export default Analysis;

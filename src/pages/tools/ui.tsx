import React from 'react';
import './tools.scss';

export const goTo = (hash: string) => {
    window.location.hash = hash;
};

const Shell = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => (
    <div className='gdt'>
        <header className='gdt__head'>
            <h2>{title}</h2>
            <p>{sub}</p>
        </header>
        {children}
    </div>
);

export default Shell;

import { createRoot } from 'react-dom/client';

import TickPulse from './index';

// Mounts TickPulse on its own, so no other component needs to know about it.
const ID = 'tickpulse-root';

if (typeof document !== 'undefined' && !document.getElementById(ID)) {
    const el = document.createElement('div');
    el.id = ID;
    document.body.appendChild(el);
    createRoot(el).render(<TickPulse />);
}

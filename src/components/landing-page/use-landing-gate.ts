import { useEffect, useState } from 'react';
import { useApiBase } from '@/hooks/useApiBase';
import { isPreviewMode } from '@/utils/is-preview-mode';

const ENTERED_KEY = 'gd_entered_workspace';

/** Decides whether logged-out visitors should see the landing page instead of the app. */
export const useLandingGate = () => {
    const { activeLoginid } = useApiBase();
    const [entered, setEntered] = useState(() => {
        try {
            return sessionStorage.getItem(ENTERED_KEY) === '1';
        } catch {
            return false;
        }
    });
    // While the OAuth redirect is being processed (?code=&state=) keep showing the app/spinner.
    const [oauth_pending, setOauthPending] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return Boolean(params.get('code') && params.get('state'));
    });

    useEffect(() => {
        if (!oauth_pending) return;
        if (activeLoginid) {
            setOauthPending(false);
            return;
        }
        const timer = setTimeout(() => setOauthPending(false), 30_000);
        return () => clearTimeout(timer);
    }, [oauth_pending, activeLoginid]);

    const enterWorkspace = () => {
        try {
            sessionStorage.setItem(ENTERED_KEY, '1');
        } catch {
            /* ignore */
        }
        setEntered(true);
    };

    let has_session = Boolean(activeLoginid);
    try {
        has_session = has_session || Boolean(localStorage.getItem('active_loginid'));
    } catch {
        /* ignore */
    }

    const show_landing = !isPreviewMode() && !has_session && !oauth_pending && !entered;
    return { show_landing, enterWorkspace };
};

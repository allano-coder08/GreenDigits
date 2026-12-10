// GreenDigits wordmark + "powered by deriv" line. Mirrors the brand lockup on the
// logged-out landing page (src/components/landing-page) so the header looks the same
// before and after login. The name comes from getAppName() (NEXT_PUBLIC_DERIV_APP_NAME
// → brand.config.json platform.name).
import { getAppName } from '../../../utils/branding';

export const BrandMark = () => {
    const appName = getAppName();

    return (
        <span className='gd-brand'>
            <span className='gd-brand__name'>{appName}</span>
            <span className='gd-brand__powered'>
                powered by <b>deriv</b>
            </span>
        </span>
    );
};

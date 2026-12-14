import { api_base } from '@/external/bot-skeleton/services/api/api-base';
import { TBrokerResult } from './engine';
import { proposalReq, TContract } from './math';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAny = any;
const getApi = (): TAny => (api_base as TAny).api;

const msg = (e: TAny): string => e?.error?.message ?? e?.message ?? (typeof e === 'string' ? e : 'Unknown error');

// Anything that is not clearly a demo account id is treated as REAL, so the confirmation always appears for it.
export const accountInfo = () => {
    const id = String((api_base as TAny).account_id || localStorage.getItem('active_loginid') || '');
    return { id, authorized: Boolean((api_base as TAny).is_authorized) && !!id, demo: /^(VR|DEM)/i.test(id) };

};

export const getBalance = async (): Promise<{ balance: number; currency: string }> => {
    const r = await getApi().send({ balance: 1 });
    return { balance: Number(r.balance.balance), currency: String(r.balance.currency) };
};

const waitForResult = (api: TAny, contractId: number, stake: number) =>
    new Promise<TBrokerResult>((resolve, reject) => {
        let done = false;
        let sub: TAny = null;
        let subId: string | undefined;

        const finish = (poc: TAny) => {
            if (done) return;
            done = true;

            clearTimeout(timer);
            sub?.unsubscribe?.();
            const id = subId ?? poc?.id;
            if (id) api.send({ forget: id }).catch(() => undefined);
            const profit = Number(poc.profit);
            resolve({ won: poc.status === 'won' || profit > 0, profit: Math.round(profit * 100) / 100 });
        };
        const isClosed = (poc: TAny) => poc && (poc.is_sold || poc.status === 'won' || poc.status === 'lost');

        const timer = setTimeout(() => {
            if (done) return;
            done = true;
            sub?.unsubscribe?.();
            const err = new Error('Settlement not confirmed within 30 seconds');
            err.name = 'SettlementTimeout';
            reject(err);

        }, 30000);

        sub = api.onMessage().subscribe((r: TAny) => {
            const poc = r?.data?.proposal_open_contract;
            if (poc && Number(poc.contract_id) === Number(contractId) && isClosed(poc)) finish(poc);
        });

        api.send({ proposal_open_contract: 1, contract_id: contractId, subscribe: 1 })
            .then((r: TAny) => {
                subId = r?.subscription?.id;
                if (isClosed(r?.proposal_open_contract)) finish(r.proposal_open_contract);
            })
            .catch(() => undefined);
    });

export const placeTrade = async (symbol: string, contract: TContract, stake: number, currency: string): Promise<TBrokerResult> => {

    const api = getApi();
    if (!api) throw new Error('Not connected to Deriv. Log in and try again.');
    try {
        const p = await api.send({ ...proposalReq(symbol, contract), amount: Math.round(stake * 100) / 100, currency });
        const prop = p?.proposal;
        if (!prop?.id) throw new Error(msg(p));
        const askPrice = Number(prop.ask_price);
        const b = await api.send({ buy: prop.id, price: askPrice });
        const buy = b?.buy;
        if (!buy?.contract_id) throw new Error(msg(b));
        return await waitForResult(api, Number(buy.contract_id), stake);
    } catch (e) {
        if (e instanceof Error && e.name === 'SettlementTimeout') throw e;
        throw new Error(msg(e));
    }
};


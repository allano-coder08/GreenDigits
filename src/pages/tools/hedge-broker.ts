import { api_base } from '@/external/bot-skeleton/services/api/api-base';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAny = any;
const getApi = (): TAny => (api_base as TAny).api;
const msg = (e: TAny): string => e?.error?.message ?? e?.message ?? (typeof e === 'string' ? e : 'Unknown error');
const round2 = (v: number) => Math.round(v * 100) / 100;

export type TLeg = { type: 'DIGITOVER' | 'DIGITUNDER'; barrier: number };
export type TQuote = { id: string; ask: number; payout: number };
export type TLegResult = { won: boolean; profit: number };

/** Live price (proposal) for one leg. Proposal ids are single-use, so ask again right before buying. */
export const quote = async (symbol: string, leg: TLeg, stake: number, currency: string, ticks: number): Promise<TQuote> => {
    const api = getApi();
    if (!api) throw new Error('Not connected to Deriv. Log in and try again.');
    const r = await api.send({
        proposal: 1,
        amount: round2(stake),
        basis: 'stake',
        contract_type: leg.type,
        currency,
        duration: ticks,
        duration_unit: 't',
        underlying_symbol: symbol,
        barrier: String(leg.barrier),
    });
    const p = r?.proposal;
    if (!p?.id) throw new Error(msg(r));
    return { id: p.id, ask: Number(p.ask_price), payout: Number(p.payout) };
};

export const buyQuote = async (q: TQuote): Promise<number> => {
    const r = await getApi().send({ buy: q.id, price: q.ask });
    const id = r?.buy?.contract_id;
    if (!id) throw new Error(msg(r));
    return Number(id);
};

export const settle = (contractId: number, timeoutMs = 90000): Promise<TLegResult> =>
    new Promise((resolve, reject) => {
        const api = getApi();
        let done = false;
        let sub: TAny = null;
        let subId: string | undefined;
        const isClosed = (poc: TAny) => poc && (poc.is_sold || poc.status === 'won' || poc.status === 'lost');
        const finish = (poc: TAny) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            sub?.unsubscribe?.();
            const id = subId ?? poc?.id;
            if (id) api.send({ forget: id }).catch(() => undefined);
            const profit = Number(poc.profit);
            resolve({ won: poc.status === 'won' || profit > 0, profit: round2(profit) });
        };
        const timer = setTimeout(() => {
            if (done) return;
            done = true;
            sub?.unsubscribe?.();
            reject(new Error('Result not confirmed in time. Check the Transactions tab.'));
        }, timeoutMs);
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

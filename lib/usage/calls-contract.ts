import { FREE_MONTHLY_MICROS, PRICES, freeCreditOf, monthOf, type Call, type PriceClass, type Taken } from './domain';
import type { Balance, CountCallResponse } from './usecase';

type Quota = { limit: number; used: number; resetTime: string };
type WithCalls<R> = R extends { balance: Balance } ? R & { quota: Quota } : R;

export type CallsRequest = { priceClass?: PriceClass };
export type CallsRefund = Omit<Call, 'taken'> & { taken?: Taken[] };
export type CallsResponse = WithCalls<CountCallResponse>;

const FREE_CALLS = FREE_MONTHLY_MICROS / PRICES.standard;

export const priceClassOf = ({ priceClass = 'standard' }: CallsRequest): PriceClass => priceClass;

export const withTaken = ({ taken, ...call }: CallsRefund): Call => ({
  ...call,
  taken: taken ?? [{ source: freeCreditOf(monthOf(call.day)).source, amountMicros: PRICES.standard }],
});

const quotaOf = ({ remainingMicros, freeResetTime }: Balance): Quota => ({
  limit: FREE_CALLS,
  used: Math.max(1, FREE_CALLS - Math.floor(remainingMicros / PRICES.standard)),
  resetTime: freeResetTime,
});

export const withCalls = (response: CountCallResponse): CallsResponse => ('balance' in response ? { ...response, quota: quotaOf(response.balance) } : response);

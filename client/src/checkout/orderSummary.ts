import type { User } from '../types';

export interface CheckoutContact {
  name: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface CheckoutBonusAccount {
  userId: number;
  balance: number;
}

export interface CheckoutBonusSelection {
  userId: number;
  amount: number;
}

export function resolveCheckoutContact(user: Pick<User, 'firstName' | 'lastName' | 'email' | 'phone'> | null, overrides: Partial<CheckoutContact>): CheckoutContact {
  return {
    name: overrides.name ?? user?.firstName ?? '',
    lastName: overrides.lastName ?? user?.lastName ?? '',
    email: overrides.email ?? user?.email ?? '',
    phone: overrides.phone ?? user?.phone ?? '',
  };
}

export function getCheckoutBonuses(subtotal: number, userId: number | null, account: CheckoutBonusAccount | null, selection: CheckoutBonusSelection | null) {
  const balance = userId !== null && account?.userId === userId ? account.balance : 0;
  const maxSpend = Math.max(0, Math.min(balance, Math.floor(subtotal * 0.30)));
  const requested = userId !== null && selection?.userId === userId ? selection.amount : 0;
  return { balance, maxSpend, spend: Math.max(0, Math.min(requested, maxSpend)) };
}

export function formatShippingAddress(city: string, address: string): string {
  const normalizedCity = city.trim().toLocaleLowerCase('ru-RU');
  const includesCity = address.split(',').some(part =>
    part.trim().replace(/^(?:г\.?|город)\s+/i, '').toLocaleLowerCase('ru-RU') === normalizedCity,
  );
  return includesCity ? address.trim() : `${city.trim()}, ${address.trim()}`;
}

export function calculateEarnedBonuses(subtotal: number, bonusToSpend: number): number {
  const goodsPaidCents = Math.max(0, Math.round((subtotal - bonusToSpend) * 100));
  const wholeCents = Math.floor(goodsPaidCents / 20);
  const remainder = goodsPaidCents % 20;
  // Match decimal Math.Round(..., 2) on the server, including midpoint-to-even.
  const roundUp = remainder > 10 || (remainder === 10 && wholeCents % 2 !== 0);
  return (wholeCents + Number(roundUp)) / 100;
}

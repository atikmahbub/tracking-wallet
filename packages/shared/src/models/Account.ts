import { AccountId, UnixTimeStampString, UserId } from "@shared/primitives";

export const ACCOUNT_TYPES = ["bank", "wallet", "cash", "card"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/**
 * Where money sits: a bank account, a mobile wallet (bKash), cash in hand.
 * Balances are entered by hand; the offline-first client works out the
 * current balance from `openingBalance` plus every entry tagged with it.
 */
export class AccountModel {
  constructor(
    public id: AccountId,
    public userId: UserId,
    public name: string,
    public type: AccountType,
    public color: string,
    // Last 4 digits of the account or card number, shown as "•• 4821".
    public last4: string | null,
    // The balance on the day the account was added.
    public openingBalance: number,
    // Picked first in "Paid from". At most one per user.
    public isDefault: boolean,
    public sortOrder: number,
    public archivedAt: UnixTimeStampString | null,
    public created: UnixTimeStampString,
    public updated: UnixTimeStampString
  ) {}
}

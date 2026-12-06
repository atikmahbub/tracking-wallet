import { AccountId, UnixTimeStampString, UserId } from "@shared/primitives";

export interface IAddAccountMoveParams {
  userId: UserId;
  // At least one is set, and never the same account twice.
  fromAccountId: AccountId | null;
  toAccountId: AccountId | null;
  amount: number;
  date: UnixTimeStampString;
  note: string | null;
}

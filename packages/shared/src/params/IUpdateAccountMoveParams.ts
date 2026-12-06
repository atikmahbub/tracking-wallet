import { AccountId, AccountMoveId, UnixTimeStampString, UserId } from "@shared/primitives";

export interface IUpdateAccountMoveParams {
  id: AccountMoveId;
  userId: UserId;
  // undefined leaves it alone; null clears it (one side must stay set)
  fromAccountId?: AccountId | null;
  toAccountId?: AccountId | null;
  amount?: number;
  date?: UnixTimeStampString;
  note?: string | null;
}

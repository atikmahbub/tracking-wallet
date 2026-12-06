import { AccountId, UnixTimeStampString, UserId } from "@shared/primitives";

export interface IAddInvestParams {
  userId: UserId;
  name: string;
  amount: number;
  note: string;
  startDate: UnixTimeStampString;
  endDate?: UnixTimeStampString;

  // The account the money moved through; null for none.
  accountId?: AccountId | null;
}

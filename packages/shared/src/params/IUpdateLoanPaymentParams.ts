import { AccountId, LoanPaymentId, UnixTimeStampString, UserId } from "@shared/primitives";

export interface IUpdateLoanPaymentParams {
  id: LoanPaymentId;
  userId: UserId;
  amount?: number;
  date?: UnixTimeStampString;
  note?: string | null;
  // undefined leaves it alone; null clears it
  accountId?: AccountId | null;
}

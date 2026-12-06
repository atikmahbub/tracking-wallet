import { LoanType } from "@shared/enums";
import { AccountId, UnixTimeStampString, UserId } from "@shared/primitives";

export interface IAddLoanParams {
  userId: UserId;
  name: string;
  amount: number;
  deadLine: UnixTimeStampString;
  loanType: LoanType;
  note: string | null;
  settledAt?: UnixTimeStampString | null;
  countInBalance?: boolean;

  // The account the money moved through; null for none.
  accountId?: AccountId | null;
}

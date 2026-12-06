import { LoanType } from "@shared/enums";
import { AccountId, LoanId, UnixTimeStampString } from "@shared/primitives";

export interface IUpdateLoanParams {
  id: LoanId;
  amount?: number;
  name?: string;
  deadLine?: UnixTimeStampString;
  note?: string | null;
  // undefined = leave unchanged, null = reopen
  settledAt?: UnixTimeStampString | null;
  // undefined = leave unchanged
  countInBalance?: boolean;

  // undefined leaves it alone; null clears it
  accountId?: AccountId | null;
}

import { EInvestStatus } from "@shared/enums";
import { AccountId, InvestId, UnixTimeStampString } from "@shared/primitives";

export interface IUpdateInvestParams {
  id: InvestId;
  amount?: number;
  name?: string;
  note?: string;
  startDate?: UnixTimeStampString;
  endDate?: UnixTimeStampString;
  status?: EInvestStatus;
  earned?: number;

  // undefined leaves it alone; null clears it
  accountId?: AccountId | null;
}

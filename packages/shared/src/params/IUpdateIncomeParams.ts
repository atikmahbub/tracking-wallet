import { AccountId, IncomeCategoryId, IncomeId, UnixTimeStampString } from "@shared/primitives";

export interface IUpdateIncomeParams {
  id: IncomeId;
  amount?: number;
  description?: string | null;
  date?: UnixTimeStampString;
  categoryId?: IncomeCategoryId | null;

  // undefined leaves it alone; null clears it
  accountId?: AccountId | null;
}

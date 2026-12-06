import { AccountType } from "@shared/models/Account";
import { AccountId, UnixTimeStampString, UserId } from "@shared/primitives";

export interface IUpdateAccountParams {
  id: AccountId;
  userId: UserId;
  name?: string;
  type?: AccountType;
  color?: string;
  // undefined leaves it alone; null clears it
  last4?: string | null;
  openingBalance?: number;
  isDefault?: boolean;
  sortOrder?: number;
  archivedAt?: UnixTimeStampString | null;
}

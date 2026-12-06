import { AccountType } from "@shared/models/Account";
import { UserId } from "@shared/primitives";

export interface IAddAccountParams {
  userId: UserId;
  name: string;
  type: AccountType;
  color: string;
  last4?: string | null;
  openingBalance: number;
  isDefault?: boolean;
  sortOrder?: number;
}

import {
  AccountId,
  AccountMoveId,
  UnixTimeStampString,
  UserId,
} from "@shared/primitives";

/**
 * Money that changes accounts without being spent or earned.
 * Both ids set: a move between two accounts (bKash to bank).
 * Only `toAccountId`: an adjustment up. Only `fromAccountId`: an adjustment down.
 */
export class AccountMoveModel {
  constructor(
    public id: AccountMoveId,
    public userId: UserId,
    public fromAccountId: AccountId | null,
    public toAccountId: AccountId | null,
    // Always positive; the direction comes from the two ids.
    public amount: number,
    public date: UnixTimeStampString,
    public note: string | null,
    public created: UnixTimeStampString,
    public updated: UnixTimeStampString
  ) {}
}

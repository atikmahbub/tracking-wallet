import { Brand, make } from "ts-brand";

export type AccountMoveId = Brand<string, "AccountMoveId">;
export const AccountMoveId = make<AccountMoveId>();

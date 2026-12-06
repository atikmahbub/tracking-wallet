import { Brand, make } from "ts-brand";

export type AccountId = Brand<string, "AccountId">;
export const AccountId = make<AccountId>();

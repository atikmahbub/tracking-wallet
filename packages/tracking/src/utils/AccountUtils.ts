import { PrismaClient } from "@prisma/client";
import { AccountId, UserId } from "@shared/primitives";
import { NotFoundError } from "@tracking/errors";
import { assertOptionalUuid } from "@tracking/utils/ValidationUtils";
import * as uuidBuffer from "uuid-buffer";

/**
 * Reads an `accountId` from a request body: absent stays undefined
 * (leave it alone), null clears it, anything else must be a uuid.
 */
export const parseAccountId = (
  value: unknown
): AccountId | null | undefined => {
  assertOptionalUuid(value, "accountId");
  if (value === undefined) return undefined;
  if (value === null) return null;
  return AccountId(value as string);
};

/**
 * The column value for an entry's `accountId`, after checking the account
 * belongs to the user. undefined stays undefined so Prisma leaves it alone.
 */
export const accountIdColumn = async (
  prisma: PrismaClient,
  accountId: AccountId | null | undefined,
  userId: UserId | string
): Promise<Buffer | null | undefined> => {
  if (accountId === undefined) return undefined;
  if (accountId === null) return null;
  const id = uuidBuffer.toBuffer(accountId);
  const account = await prisma.account.findUnique({ where: { id } });
  if (!account || account.userId !== userId) {
    throw new NotFoundError("Account not found");
  }
  return id;
};

/**
 * Like `accountIdColumn`, for updates that only know the entry's id: the
 * account must belong to whoever owns the loan or investment.
 */
export const accountColumnForEntry = async (
  prisma: PrismaClient,
  entity: "loan" | "invest",
  entryId: string,
  accountId: AccountId | null | undefined
): Promise<Buffer | null | undefined> => {
  if (accountId == null) return accountId;
  const where = { where: { id: uuidBuffer.toBuffer(entryId) } };
  const entry =
    entity === "loan"
      ? await prisma.loan.findUnique(where)
      : await prisma.invest.findUnique(where);
  if (!entry) {
    throw new NotFoundError(`${entity === "loan" ? "Loan" : "Invest"} not found`);
  }
  return accountIdColumn(prisma, accountId, entry.userId);
};

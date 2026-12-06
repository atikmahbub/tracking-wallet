import { PrismaClient } from "@prisma/client";
import { AccountModel } from "@shared/models";
import { IAddAccountParams, IUpdateAccountParams } from "@shared/params";
import { AccountId, makeUnixTimestampToISOString, UserId } from "@shared/primitives";
import { DatabaseError, NotFoundError, UnAuthorizedError } from "@tracking/errors";
import { PresentationService } from "@tracking/utils/presentationService";
import { recordTombstone } from "@tracking/utils/SyncUtils";
import { v4 } from "uuid";
import * as uuidBuffer from "uuid-buffer";

const toDate = (value: string | null | undefined): Date | null | undefined =>
  value === undefined
    ? undefined
    : value === null
    ? null
    : new Date(makeUnixTimestampToISOString(Number(value)));

// Entries that can point at an account; cleared when it is deleted.
const LINKED = ["expense", "income", "loan", "invest", "loanPayment", "recurringRule"] as const;

export class AccountService {
  private presentationService = new PresentationService();

  constructor(private prisma: PrismaClient) {}

  // The offline-first client works out balances itself; the server stores
  // what it is sent.
  async addAccount(params: IAddAccountParams): Promise<AccountModel> {
    try {
      const { userId, name, type, color, last4, openingBalance, isDefault, sortOrder } =
        params;
      const id = uuidBuffer.toBuffer(v4());
      const create = this.prisma.account.create({
        data: {
          id,
          userId,
          name,
          type,
          color,
          last4: last4 ?? null,
          openingBalance,
          isDefault: isDefault ?? false,
          sortOrder: sortOrder ?? 0,
        },
      });
      // Only one account is picked first in "Paid from".
      const account = isDefault
        ? (await this.prisma.$transaction([this.unsetDefault(userId), create]))[1]
        : await create;
      return this.presentationService.toAccountModel(account);
    } catch (error) {
      throw new DatabaseError("error in creating the account");
    }
  }

  async getAccountsByUserId(userId: UserId): Promise<AccountModel[]> {
    try {
      const accounts = await this.prisma.account.findMany({
        where: { userId },
        orderBy: [{ sortOrder: "asc" }, { created: "asc" }],
      });
      return accounts.map((a) => this.presentationService.toAccountModel(a));
    } catch (error) {
      throw new DatabaseError("error in getting the user accounts");
    }
  }

  async updateAccount(params: IUpdateAccountParams): Promise<AccountModel> {
    try {
      const { id, userId, name, type, color, last4, openingBalance, isDefault, sortOrder, archivedAt } =
        params;
      await this.assertOwnership(id, userId);
      const key = uuidBuffer.toBuffer(id);
      const update = this.prisma.account.update({
        where: { id: key },
        data: {
          name,
          type,
          color,
          last4,
          openingBalance,
          isDefault,
          sortOrder,
          archivedAt: toDate(archivedAt),
        },
      });
      const account = isDefault
        ? (await this.prisma.$transaction([this.unsetDefault(userId, key), update]))[1]
        : await update;
      return this.presentationService.toAccountModel(account);
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof UnAuthorizedError) {
        throw error;
      }
      throw new DatabaseError("error in updating the account");
    }
  }

  async deleteAccount(id: AccountId, userId: UserId): Promise<void> {
    try {
      await this.assertOwnership(id, userId);
      const accountId = uuidBuffer.toBuffer(id);
      const moves = await this.prisma.accountMove.findMany({
        where: { OR: [{ fromAccountId: accountId }, { toAccountId: accountId }] },
        select: { id: true },
      });
      // Moves go with the account (cascade); record them so other devices
      // drop them too. Entries paid from it stay, minus the link.
      await this.prisma.$transaction([
        ...moves.map((m) => recordTombstone(this.prisma, "accountMove", m.id, userId)),
        ...LINKED.map((model) =>
          (this.prisma[model] as any).updateMany({
            where: { accountId },
            data: { accountId: null },
          })
        ),
        this.prisma.account.delete({ where: { id: accountId } }),
        recordTombstone(this.prisma, "account", accountId, userId),
      ]);
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof UnAuthorizedError) {
        throw error;
      }
      throw new DatabaseError("error in deleting the account");
    }
  }

  private unsetDefault(userId: UserId, except?: Buffer) {
    return this.prisma.account.updateMany({
      where: { userId, isDefault: true, ...(except ? { NOT: { id: except } } : {}) },
      data: { isDefault: false },
    });
  }

  private async assertOwnership(id: AccountId, userId: UserId): Promise<void> {
    const account = await this.prisma.account.findUnique({
      where: { id: uuidBuffer.toBuffer(id) },
    });
    if (!account) {
      throw new NotFoundError("Account not found");
    }
    if (account.userId !== userId) {
      throw new UnAuthorizedError("Not authorized to modify this account");
    }
  }
}

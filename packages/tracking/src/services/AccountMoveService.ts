import { PrismaClient } from "@prisma/client";
import { AccountMoveModel } from "@shared/models";
import { IAddAccountMoveParams, IUpdateAccountMoveParams } from "@shared/params";
import { AccountMoveId, UserId } from "@shared/primitives";
import {
  DatabaseError,
  MissingFieldError,
  NotFoundError,
  UnAuthorizedError,
} from "@tracking/errors";
import { accountIdColumn } from "@tracking/utils/AccountUtils";
import { PresentationService } from "@tracking/utils/presentationService";
import { recordTombstone } from "@tracking/utils/SyncUtils";
import { v4 } from "uuid";
import * as uuidBuffer from "uuid-buffer";

const toDate = (value: string) => new Date(Number(value) * 1000);

// At least one side, and never the same account on both.
const assertSides = (from: Buffer | null, to: Buffer | null): void => {
  if (!from && !to) {
    throw new MissingFieldError("fromAccountId or toAccountId is required");
  }
  if (from && to && from.equals(to)) {
    throw new MissingFieldError("fromAccountId and toAccountId must differ");
  }
};

export class AccountMoveService {
  private presentationService = new PresentationService();

  constructor(private prisma: PrismaClient) {}

  async addAccountMove(params: IAddAccountMoveParams): Promise<AccountMoveModel> {
    const { userId, amount, date, note } = params;
    const fromAccountId =
      (await accountIdColumn(this.prisma, params.fromAccountId, userId)) ?? null;
    const toAccountId =
      (await accountIdColumn(this.prisma, params.toAccountId, userId)) ?? null;
    assertSides(fromAccountId, toAccountId);
    try {
      const move = await this.prisma.accountMove.create({
        data: {
          id: uuidBuffer.toBuffer(v4()),
          userId,
          fromAccountId,
          toAccountId,
          amount,
          date: toDate(date),
          note,
        },
      });
      return this.presentationService.toAccountMoveModel(move);
    } catch (error) {
      throw new DatabaseError("error in creating the account move");
    }
  }

  async getAccountMovesByUserId(userId: UserId): Promise<AccountMoveModel[]> {
    try {
      const moves = await this.prisma.accountMove.findMany({
        where: { userId },
        orderBy: { date: "desc" },
      });
      return moves.map((m) => this.presentationService.toAccountMoveModel(m));
    } catch (error) {
      throw new DatabaseError("error in getting the account moves");
    }
  }

  async updateAccountMove(
    params: IUpdateAccountMoveParams
  ): Promise<AccountMoveModel> {
    const { id, userId, amount, date, note } = params;
    const existing = await this.findOwned(id, userId);
    const fromAccountId = await accountIdColumn(this.prisma, params.fromAccountId, userId);
    const toAccountId = await accountIdColumn(this.prisma, params.toAccountId, userId);
    assertSides(
      fromAccountId === undefined ? existing.fromAccountId : fromAccountId,
      toAccountId === undefined ? existing.toAccountId : toAccountId
    );
    try {
      const move = await this.prisma.accountMove.update({
        where: { id: existing.id },
        data: {
          fromAccountId,
          toAccountId,
          amount,
          date: date === undefined ? undefined : toDate(date),
          note,
        },
      });
      return this.presentationService.toAccountMoveModel(move);
    } catch (error) {
      throw new DatabaseError("error in updating the account move");
    }
  }

  async deleteAccountMove(id: AccountMoveId, userId: UserId): Promise<void> {
    const existing = await this.findOwned(id, userId);
    try {
      await this.prisma.$transaction([
        this.prisma.accountMove.delete({ where: { id: existing.id } }),
        recordTombstone(this.prisma, "accountMove", existing.id, userId),
      ]);
    } catch (error) {
      throw new DatabaseError("error in deleting the account move");
    }
  }

  private async findOwned(id: AccountMoveId, userId: UserId) {
    const move = await this.prisma.accountMove.findUnique({
      where: { id: uuidBuffer.toBuffer(id) },
    });
    if (!move) {
      throw new NotFoundError("Account move not found");
    }
    if (move.userId !== userId) {
      throw new UnAuthorizedError("Not authorized to modify this account move");
    }
    return move;
  }
}

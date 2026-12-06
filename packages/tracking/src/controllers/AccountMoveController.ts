import { AccountMoveId, UserId } from "@shared/primitives";
import { MissingFieldError } from "@tracking/errors";
import { AccountMoveService } from "@tracking/services/AccountMoveService";
import { parseAccountId } from "@tracking/utils/AccountUtils";
import { AuthenticationUtils } from "@tracking/utils/AuthenticationUtils";
import {
  assertPositiveAmount,
  assertTimestamp,
  assertUuid,
} from "@tracking/utils/ValidationUtils";
import { NextFunction, Request, Response } from "express";

const assertOptionalNote = (value: unknown): void => {
  if (value !== undefined && value !== null && (typeof value !== "string" || value.length > 512)) {
    throw new MissingFieldError("note is invalid");
  }
};

export class AccountMoveController {
  constructor(private accountMoveService: AccountMoveService) {}

  async addAccountMove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId, fromAccountId, toAccountId, amount, date, note } = req.body;

      assertPositiveAmount(amount);
      assertTimestamp(date, "date");
      assertOptionalNote(note);

      const move = await this.accountMoveService.addAccountMove({
        userId: UserId(userId),
        fromAccountId: parseAccountId(fromAccountId) ?? null,
        toAccountId: parseAccountId(toAccountId) ?? null,
        amount: Number(amount),
        date: date,
        note: note ?? null,
      });
      res.status(201).json(move);
    } catch (error) {
      next(error);
    }
  }

  async getAccountMovesByUserId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId } = req.params;
      const moves = await this.accountMoveService.getAccountMovesByUserId(UserId(userId));
      res.status(200).json(moves);
    } catch (error) {
      next(error);
    }
  }

  async updateAccountMove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { id } = req.params;
      const userId = req.body.userId || req.query.userId;
      const { fromAccountId, toAccountId, amount, date, note } = req.body;

      assertUuid(id, "id");
      if (amount !== undefined) assertPositiveAmount(amount);
      if (date !== undefined) assertTimestamp(date, "date");
      assertOptionalNote(note);

      const move = await this.accountMoveService.updateAccountMove({
        id: AccountMoveId(id),
        userId: UserId(String(userId)),
        fromAccountId: parseAccountId(fromAccountId),
        toAccountId: parseAccountId(toAccountId),
        amount: amount === undefined ? undefined : Number(amount),
        date,
        note,
      });
      res.status(200).json(move);
    } catch (error) {
      next(error);
    }
  }

  async deleteAccountMove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { id } = req.params;
      const userId = req.query.userId || req.body.userId;
      assertUuid(id, "id");
      await this.accountMoveService.deleteAccountMove(
        AccountMoveId(id),
        UserId(String(userId))
      );
      res.status(200).json();
    } catch (error) {
      next(error);
    }
  }
}

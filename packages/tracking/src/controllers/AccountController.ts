import { ACCOUNT_TYPES } from "@shared/models";
import { AccountId, UserId } from "@shared/primitives";
import { MissingFieldError } from "@tracking/errors";
import { AccountService } from "@tracking/services/AccountService";
import { AuthenticationUtils } from "@tracking/utils/AuthenticationUtils";
import {
  assertOneOf,
  assertOptionalTimestamp,
  assertUuid,
} from "@tracking/utils/ValidationUtils";
import { NextFunction, Request, Response } from "express";

const assertText = (value: unknown, field: string, max: number): void => {
  if (typeof value !== "string" || value.trim() === "" || value.length > max) {
    throw new MissingFieldError(`${field} is invalid`);
  }
};

const assertOptionalBoolean = (value: unknown, field: string): void => {
  if (value !== undefined && typeof value !== "boolean") {
    throw new MissingFieldError(`${field} must be true or false`);
  }
};

// A balance can be below zero (an overdrawn account or a card).
const assertBalance = (value: unknown): void => {
  if (
    value === null ||
    value === "" ||
    typeof value === "boolean" ||
    !Number.isFinite(Number(value))
  ) {
    throw new MissingFieldError("openingBalance must be a number");
  }
};

const assertLast4 = (value: unknown): void => {
  if (value !== undefined && value !== null && !/^\d{4}$/.test(String(value))) {
    throw new MissingFieldError("last4 must be 4 digits");
  }
};

const assertOptionalInt = (value: unknown, field: string): void => {
  if (value !== undefined && !Number.isInteger(value)) {
    throw new MissingFieldError(`${field} must be a whole number`);
  }
};

export class AccountController {
  constructor(private accountService: AccountService) {}

  async addAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId, name, type, color, last4, openingBalance, isDefault, sortOrder } =
        req.body;

      if (!name || !type || !color || openingBalance === undefined) {
        throw new MissingFieldError("Fields are missing!");
      }
      assertText(name, "name", 64);
      assertOneOf(type, ACCOUNT_TYPES, "type");
      assertText(color, "color", 32);
      assertLast4(last4);
      assertBalance(openingBalance);
      assertOptionalBoolean(isDefault, "isDefault");
      assertOptionalInt(sortOrder, "sortOrder");

      const account = await this.accountService.addAccount({
        userId: UserId(userId),
        name,
        type,
        color,
        last4: last4 == null ? null : String(last4),
        openingBalance: Number(openingBalance),
        isDefault: isDefault === true,
        sortOrder,
      });
      res.status(201).json(account);
    } catch (error) {
      next(error);
    }
  }

  async getAccountsByUserId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId } = req.params;
      const accounts = await this.accountService.getAccountsByUserId(UserId(userId));
      res.status(200).json(accounts);
    } catch (error) {
      next(error);
    }
  }

  async updateAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { id } = req.params;
      const userId = req.body.userId || req.query.userId;
      const { name, type, color, last4, openingBalance, isDefault, sortOrder, archivedAt } =
        req.body;

      assertUuid(id, "id");
      if (name !== undefined) assertText(name, "name", 64);
      if (type !== undefined) assertOneOf(type, ACCOUNT_TYPES, "type");
      if (color !== undefined) assertText(color, "color", 32);
      assertLast4(last4);
      if (openingBalance !== undefined) assertBalance(openingBalance);
      assertOptionalBoolean(isDefault, "isDefault");
      assertOptionalInt(sortOrder, "sortOrder");
      assertOptionalTimestamp(archivedAt, "archivedAt");

      const account = await this.accountService.updateAccount({
        id: AccountId(id),
        userId: UserId(String(userId)),
        name,
        type,
        color,
        // absent key stays undefined -> unchanged; explicit null -> clear
        last4: last4 == null ? last4 : String(last4),
        openingBalance: openingBalance === undefined ? undefined : Number(openingBalance),
        isDefault,
        sortOrder,
        archivedAt,
      });
      res.status(200).json(account);
    } catch (error) {
      next(error);
    }
  }

  async deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { id } = req.params;
      const userId = req.query.userId || req.body.userId;
      assertUuid(id, "id");
      await this.accountService.deleteAccount(AccountId(id), UserId(String(userId)));
      res.status(200).json();
    } catch (error) {
      next(error);
    }
  }
}

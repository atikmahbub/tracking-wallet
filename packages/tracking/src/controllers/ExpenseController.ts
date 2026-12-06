import { Request, Response, NextFunction } from "express";
import ExpenseService from "@tracking/services/ExpenseServices";
import { IAddExpenseParams } from "@shared/params";
import { CategoryId, ExpenseId, Month, UserId, Year, RecurringRuleId, SavingsGoalId } from "@shared/primitives";
import { startOfMonth, endOfMonth } from "date-fns";
import { assertOptionalUuid, assertRecurringOccurrence } from "@tracking/utils/ValidationUtils";
import { parseAccountId } from "@tracking/utils/AccountUtils";
import { AuthenticationUtils } from "@tracking/utils/AuthenticationUtils";
import { MissingFieldError } from "@tracking/errors";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import MonthlyLimitService from "@tracking/services/MonthlyLimitService";
import prisma from "@tracking/utils/prisma";

const timeZone = "Asia/Dhaka";
class ExpenseController {
  private expenseService: ExpenseService;
  private monthlyLimitService: MonthlyLimitService;

  constructor(expenseService: ExpenseService) {
    this.expenseService = expenseService;
    this.monthlyLimitService = new MonthlyLimitService(prisma);
  }

  async addExpense(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const {
        userId,
        amount,
        description,
        date,
        categoryId,
        recurringRuleId,
        occurrenceDate,
        savingsGoalId,
        accountId,
      } = req.body;

      if (!amount || !date) {
        throw new MissingFieldError("Amount, Date are required");
      }
      assertRecurringOccurrence(recurringRuleId, occurrenceDate);
      assertOptionalUuid(savingsGoalId, "savingsGoalId");

      const params: IAddExpenseParams = {
        userId: UserId(userId),
        amount: Number(amount),
        description: description ?? null,
        date: date,
        categoryId: categoryId ? CategoryId(categoryId) : undefined,
        recurringRuleId: recurringRuleId ? RecurringRuleId(recurringRuleId) : null,
        occurrenceDate: occurrenceDate ?? null,
        savingsGoalId: savingsGoalId ? SavingsGoalId(savingsGoalId) : null,
        accountId: parseAccountId(accountId) ?? null,
      };

      const newExpense = await this.expenseService.addExpense(params);
      res.status(201).json(newExpense);
      return;
    } catch (error) {
      next(error);
    }
  }

  async getExpenseByUserIdAndMonth(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId } = req.params;
      const date = req.query.date;

      if (!date) {
        throw new MissingFieldError("Date are required");
      }

      const extractedDate = toZonedTime(
        new Date(parseInt(date.toString()) * 1000),
        timeZone
      );
      const startDate = fromZonedTime(startOfMonth(extractedDate), timeZone);
      const endDate = fromZonedTime(endOfMonth(extractedDate), timeZone);

      const expenses = await this.expenseService.getExpenseByUserIdAndMonth(
        UserId(userId),
        startDate,
        endDate
      );
      res.status(200).json(expenses);
    } catch (error) {
      next(error);
    }
  }

  async getExpenseAnalytics(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId, date } = req.query;

      if (!date) {
        throw new MissingFieldError("Date are required");
      }

      const extractedDate = toZonedTime(
        new Date(parseInt(date.toString()) * 1000),
        timeZone
      );
      const startDate = fromZonedTime(startOfMonth(extractedDate), timeZone);
      const endDate = fromZonedTime(endOfMonth(extractedDate), timeZone);

      const analytics = await this.expenseService.getExpenseAnalytics(
        this.extractUserId(userId),
        startDate,
        endDate
      );

      res.status(200).json(analytics);
    } catch (error) {
      next(error);
    }
  }

  async updateExpense(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { amount, date, description, categoryId, savingsGoalId, accountId } =
        req.body;

      if (!id) {
        throw new MissingFieldError("Id is required!");
      }
      assertOptionalUuid(savingsGoalId, "savingsGoalId");

      const parsedCategoryId =
        categoryId === undefined
          ? undefined
          : categoryId === null
          ? null
          : CategoryId(categoryId);

      const updatedExpense = await this.expenseService.updateExpense({
        id: ExpenseId(id),
        amount: amount !== undefined ? Number(amount) : undefined,
        date: date,
        description: description,
        categoryId: parsedCategoryId,
        // absent key stays undefined -> unchanged; explicit null -> clear
        savingsGoalId:
          savingsGoalId === undefined
            ? undefined
            : savingsGoalId === null
            ? null
            : SavingsGoalId(savingsGoalId),
        accountId: parseAccountId(accountId),
      });

      res.status(200).json(updatedExpense);
    } catch (error) {
      next(error);
    }
  }

  async deleteExpense(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;

      if (!id) {
        throw new MissingFieldError("id is required");
      }

      await this.expenseService.deleteExpense(ExpenseId(id));
      res.status(200).json();
    } catch (error) {
      next(error);
    }
  }

  async exceedExpenseNotification(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      AuthenticationUtils.assureUserHasUserId(req);
      const { userId } = req.params;
      if (!userId) {
        throw new MissingFieldError("User id is required");
      }
      const extractedDate = toZonedTime(new Date(), timeZone);
      const startDate = fromZonedTime(startOfMonth(extractedDate), timeZone);
      const endDate = fromZonedTime(endOfMonth(extractedDate), timeZone);

      const expenses = await this.expenseService.getExpenseByUserIdAndMonth(
        UserId(userId),
        startDate,
        endDate
      );

      const totalExpense = expenses.reduce((acc, crr) => {
        acc += crr.amount;
        return acc;
      }, 0);

      const monthlyLimit =
        await this.monthlyLimitService.getMonthlyLimitByUserId({
          userId: UserId(userId),
          month: (extractedDate.getMonth() + 1) as Month,
          year: extractedDate.getFullYear() as Year,
        });

      const isExceeded = monthlyLimit
        ? totalExpense > monthlyLimit.limit
        : false;

      res.json(isExceeded);
    } catch (error) {
      next(error);
    }
  }

  private extractUserId(userId: unknown): UserId {
    const parsed = userId?.toString();
    if (!parsed) {
      throw new MissingFieldError("User id is required");
    }
    return UserId(parsed);
  }
}

export default ExpenseController;

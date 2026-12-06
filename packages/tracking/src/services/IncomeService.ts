import { PrismaClient } from "@prisma/client";
import {
  IncomeAnalyticsModel,
  IncomeCategoryBreakdownModel,
  IncomeModel,
  IncomeTopCategoryModel,
} from "@shared/models";
import { v4 } from "uuid";
import * as uuidBuffer from "uuid-buffer";
import { isUniqueViolation } from "@tracking/utils/PrismaUtils";
import { accountIdColumn } from "@tracking/utils/AccountUtils";
import { PresentationService } from "@tracking/utils/presentationService";
import { IAddIncomeParams, IUpdateIncomeParams } from "@shared/params";
import {
  IncomeCategoryId,
  IncomeId,
  UserId,
} from "@shared/primitives";
import { DatabaseError, NotFoundError } from "@tracking/errors";
import { recordTombstone } from "@tracking/utils/SyncUtils";

class IncomeService {
  private prisma: PrismaClient;
  private presentationService: PresentationService;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.presentationService = new PresentationService();
  }

  private async findOccurrence(
    params: IAddIncomeParams
  ): Promise<IncomeModel | null> {
    if (!params.recurringRuleId || !params.occurrenceDate) {
      return null;
    }
    const row = await this.prisma.income.findFirst({
      where: {
        userId: params.userId,
        recurringRuleId: uuidBuffer.toBuffer(params.recurringRuleId),
        occurrenceDate: new Date(Number(params.occurrenceDate) * 1000),
      },
      include: {
        category: true,
      },
    });
    return row ? this.presentationService.toIncomeModel(row) : null;
  }

  async addIncome(params: IAddIncomeParams): Promise<IncomeModel> {
    try {
      const { userId, description, date, amount, categoryId } = params;

      // An occurrence a rule already produced (pushed by another device, or a
      // retried push) comes back as the existing row instead of a duplicate.
      const existing = await this.findOccurrence(params);
      if (existing) {
        return existing;
      }

      if (categoryId) {
        await this.assertCategoryExists(categoryId);
      }
      const accountId = await accountIdColumn(this.prisma, params.accountId, userId);

      const newIncome = await this.prisma.income.create({
        data: {
          id: uuidBuffer.toBuffer(v4()),
          userId: userId,
          amount: amount,
          date: new Date(Number(date) * 1000),
          description: description,
          categoryId: categoryId ? uuidBuffer.toBuffer(categoryId) : undefined,
          recurringRuleId: params.recurringRuleId
            ? uuidBuffer.toBuffer(params.recurringRuleId)
            : null,
          occurrenceDate: params.occurrenceDate
            ? new Date(Number(params.occurrenceDate) * 1000)
            : null,
          accountId: accountId ?? null,
        },
        include: {
          category: true,
        },
      });
      return this.presentationService.toIncomeModel(newIncome);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      // Lost a race with a concurrent add of the same occurrence.
      if (isUniqueViolation(error)) {
        const existing = await this.findOccurrence(params);
        if (existing) {
          return existing;
        }
      }
      throw new DatabaseError("Error creating income");
    }
  }

  async getIncomeByUserIdAndMonth(
    userId: UserId,
    startDate: Date,
    endDate: Date,
  ): Promise<IncomeModel[]> {
    try {
      const incomes = await this.prisma.income.findMany({
        where: {
          userId: userId,
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: {
          created: "desc",
        },
        include: {
          category: true,
        },
      });

      return incomes.map((income) =>
        this.presentationService.toIncomeModel(income),
      );
    } catch (error) {
      throw new DatabaseError("Error in getting incomes");
    }
  }

  async updateIncome(params: IUpdateIncomeParams): Promise<IncomeModel> {
    try {
      const { id, amount, date, description, categoryId } = params;

      const existingIncome = await this.prisma.income.findUnique({
        where: {
          id: uuidBuffer.toBuffer(id),
        },
      });

      if (!existingIncome) {
        throw new NotFoundError("Income not found");
      }

      if (categoryId) {
        await this.assertCategoryExists(categoryId);
      }
      const accountId = await accountIdColumn(
        this.prisma,
        params.accountId,
        existingIncome.userId
      );

      const updatedIncome = await this.prisma.income.update({
        where: {
          id: uuidBuffer.toBuffer(id),
        },
        data: {
          amount: amount,
          date: date ? new Date(Number(date) * 1000) : undefined,
          description: description,
          categoryId:
            categoryId !== undefined
              ? categoryId
                ? uuidBuffer.toBuffer(categoryId)
                : null
              : undefined,
          accountId,
        },
        include: {
          category: true,
        },
      });

      return this.presentationService.toIncomeModel(updatedIncome);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError("error in updating the income");
    }
  }

  async deleteIncome(id: IncomeId): Promise<void> {
    try {
      const incomeId = uuidBuffer.toBuffer(id);
      const row = await this.prisma.income.findUnique({ where: { id: incomeId } });
      if (!row) {
        throw new NotFoundError("Income not found");
      }
      await this.prisma.$transaction([
        this.prisma.income.delete({ where: { id: incomeId } }),
        recordTombstone(this.prisma, "income", incomeId, row.userId),
      ]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError("error in deleting the income");
    }
  }

  async getIncomeAnalytics(
    userId: UserId,
    startDate: Date,
    endDate: Date,
  ): Promise<IncomeAnalyticsModel> {
    try {
      const incomes = await this.prisma.income.findMany({
        where: {
          userId,
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        include: {
          category: true,
        },
      });

      const totalIncome = incomes.reduce(
        (sum, income) => sum + income.amount,
        0,
      );

      const breakdownMap = new Map<
        string,
        {
          categoryId: IncomeCategoryId | null;
          categoryName: string | null;
          total: number;
        }
      >();

      incomes.forEach((income) => {
        const key = income.categoryId
          ? uuidBuffer.toString(income.categoryId)
          : "uncategorized";

        const existing = breakdownMap.get(key);
        const categoryIdValue = income.categoryId ? IncomeCategoryId(key) : null;
        const categoryNameValue = income.category?.name ?? "Uncategorized";

        if (existing) {
          existing.total += income.amount;
        } else {
          breakdownMap.set(key, {
            categoryId: categoryIdValue,
            categoryName: categoryNameValue,
            total: income.amount,
          });
        }
      });

      const categoryBreakdown = Array.from(breakdownMap.values())
        .map(
          (item) =>
            new IncomeCategoryBreakdownModel(
              item.categoryId,
              item.categoryName,
              Number(item.total.toFixed(2)),
              totalIncome
                ? Number(((item.total / totalIncome) * 100).toFixed(2))
                : 0,
            ),
        )
        .sort((a, b) => b.totalAmount - a.totalAmount);

      const topCategory =
        categoryBreakdown.length > 0
          ? new IncomeTopCategoryModel(
              categoryBreakdown[0].categoryId,
              categoryBreakdown[0].categoryName,
              categoryBreakdown[0].totalAmount,
            )
          : null;

      return new IncomeAnalyticsModel(
        Number(totalIncome.toFixed(2)),
        categoryBreakdown,
        topCategory,
      );
    } catch (error) {
      throw new DatabaseError("error generating income analytics");
    }
  }

  private async assertCategoryExists(categoryId: IncomeCategoryId): Promise<void> {
    const category = await this.prisma.incomeCategory.findUnique({
      where: {
        id: uuidBuffer.toBuffer(categoryId),
      },
    });

    if (!category) {
      throw new NotFoundError("Income Category not found");
    }
  }
}

export default IncomeService;

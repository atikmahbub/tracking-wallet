import {
  ExpenseModel,
  UserModel,
  MonthlyLimitModel,
  LoanModel,
  InvestModel,
  CategoryModel,
  IncomeModel,
  IncomeCategoryModel,
  LoanPaymentModel,
  SavingsEntryModel,
  SavingsGoalModel,
  RecurringRuleModel,
  AccountModel,
  AccountMoveModel,
  AccountType,
  ACCOUNT_TYPES,
} from "@shared/models";
import {
  EInvestStatus,
  Expense,
  Invest,
  Loan,
  LoanType,
  MonthlyLimit,
  User,
  Category,
  Income,
  IncomeCategory,
  LoanPayment,
  SavingsEntry,
  SavingsGoal,
  RecurringRule,
  Account,
  AccountMove,
} from "@prisma/client";
import * as uuidBuffer from "uuid-buffer";
import {
  makeUnixTimestampString,
  UserId,
  ExpenseId,
  Month,
  Year,
  MonthlyLimitId,
  URLString,
  LoanId,
  InvestId,
  CategoryId,
  IncomeId,
  IncomeCategoryId,
  LoanPaymentId,
  SavingsEntryId,
  SavingsGoalId,
  RecurringRuleId,
  AccountId,
  AccountMoveId,
} from "@shared/primitives";
import {
  LoanType as LoanTypeEnum,
  EInvestStatus as EInvestStatusEnum,
} from "@shared/enums";

export class PresentationService {
  public toExpenseModel(
    expense: Expense & { category?: Category | null }
  ): ExpenseModel {
    const categoryModel =
      expense.category && expense.categoryId
        ? this.toCategoryModel(expense.category)
        : null;

    return new ExpenseModel(
      ExpenseId(uuidBuffer.toString(expense.id)),
      UserId(expense.userId),
      expense.amount,
      expense.description,
      makeUnixTimestampString(expense.date.getTime()),
      makeUnixTimestampString(expense.updated.getTime()),
      makeUnixTimestampString(expense.created.getTime()),
      expense.categoryId
        ? CategoryId(uuidBuffer.toString(expense.categoryId))
        : null,
      categoryModel,
      expense.recurringRuleId
        ? RecurringRuleId(uuidBuffer.toString(expense.recurringRuleId))
        : null,
      expense.occurrenceDate
        ? makeUnixTimestampString(expense.occurrenceDate.getTime())
        : null,
      expense.savingsGoalId
        ? SavingsGoalId(uuidBuffer.toString(expense.savingsGoalId))
        : null,
      expense.accountId
        ? AccountId(uuidBuffer.toString(expense.accountId))
        : null
    );
  }

  public toMonthLimitModel(monthlyLimit: MonthlyLimit): MonthlyLimitModel {
    return new MonthlyLimitModel(
      MonthlyLimitId(uuidBuffer.toString(monthlyLimit.id)),
      UserId(monthlyLimit.userId),
      monthlyLimit.month as Month,
      monthlyLimit.year as Year,
      monthlyLimit.limit,
      makeUnixTimestampString(monthlyLimit.updated.getTime()),
      makeUnixTimestampString(monthlyLimit.created.getTime()),
      monthlyLimit.repeat
    );
  }

  public toUserModel(user: User): UserModel {
    return new UserModel(
      UserId(user.userId),
      user.name,
      user.email,
      URLString(user.profilePicture),
      makeUnixTimestampString(user.updated.getTime()),
      makeUnixTimestampString(user.created.getTime()),
      user.carryOverEnabled,
      user.accountsEnabled
    );
  }

  public toLoanModel(loan: Loan): LoanModel {
    return new LoanModel(
      LoanId(uuidBuffer.toString(loan.id)),
      UserId(loan.userId),
      loan.name,
      loan.amount,
      loan.note,
      loan.deadLine ? makeUnixTimestampString(loan.deadLine.getTime()) : null,
      loan.loanType === LoanType.GIVEN
        ? LoanTypeEnum.GIVEN
        : LoanTypeEnum.TAKEN,
      makeUnixTimestampString(loan.updated.getTime()),
      makeUnixTimestampString(loan.created.getTime()),
      loan.settledAt ? makeUnixTimestampString(loan.settledAt.getTime()) : null,
      loan.countInBalance,
      loan.accountId
        ? AccountId(uuidBuffer.toString(loan.accountId))
        : null
    );
  }

  public toRecurringRuleModel(rule: RecurringRule): RecurringRuleModel {
    const optional = (date: Date | null) =>
      date ? makeUnixTimestampString(date.getTime()) : null;
    return new RecurringRuleModel(
      RecurringRuleId(uuidBuffer.toString(rule.id)),
      UserId(rule.userId),
      rule.type as RecurringRuleModel["type"],
      rule.amount,
      rule.description,
      rule.categoryId ? uuidBuffer.toString(rule.categoryId) : null,
      rule.frequency as RecurringRuleModel["frequency"],
      makeUnixTimestampString(rule.startDate.getTime()),
      optional(rule.endDate),
      optional(rule.pausedAt),
      optional(rule.lastRunDate),
      makeUnixTimestampString(rule.created.getTime()),
      makeUnixTimestampString(rule.updated.getTime()),
      rule.accountId ? uuidBuffer.toString(rule.accountId) : null
    );
  }

  public toLoanPaymentModel(payment: LoanPayment): LoanPaymentModel {
    return new LoanPaymentModel(
      LoanPaymentId(uuidBuffer.toString(payment.id)),
      LoanId(uuidBuffer.toString(payment.loanId)),
      UserId(payment.userId),
      payment.amount,
      makeUnixTimestampString(payment.date.getTime()),
      payment.note,
      makeUnixTimestampString(payment.created.getTime()),
      makeUnixTimestampString(payment.updated.getTime()),
      payment.kind === "topup" ? "topup" : "repayment",
      payment.accountId ? uuidBuffer.toString(payment.accountId) : null
    );
  }

  public toSavingsGoalModel(goal: SavingsGoal): SavingsGoalModel {
    return new SavingsGoalModel(
      SavingsGoalId(uuidBuffer.toString(goal.id)),
      UserId(goal.userId),
      goal.name,
      goal.icon,
      goal.target,
      goal.kind === "general" ? "general" : "goal",
      goal.targetDate ? makeUnixTimestampString(goal.targetDate.getTime()) : null,
      goal.refill,
      goal.reachedAt ? makeUnixTimestampString(goal.reachedAt.getTime()) : null,
      makeUnixTimestampString(goal.created.getTime()),
      makeUnixTimestampString(goal.updated.getTime())
    );
  }

  public toSavingsEntryModel(entry: SavingsEntry): SavingsEntryModel {
    return new SavingsEntryModel(
      SavingsEntryId(uuidBuffer.toString(entry.id)),
      SavingsGoalId(uuidBuffer.toString(entry.goalId)),
      UserId(entry.userId),
      entry.amount,
      makeUnixTimestampString(entry.date.getTime()),
      entry.note,
      makeUnixTimestampString(entry.created.getTime()),
      makeUnixTimestampString(entry.updated.getTime())
    );
  }

  public toAccountModel(account: Account): AccountModel {
    const type = (ACCOUNT_TYPES as readonly string[]).includes(account.type)
      ? (account.type as AccountType)
      : "bank";
    return new AccountModel(
      AccountId(uuidBuffer.toString(account.id)),
      UserId(account.userId),
      account.name,
      type,
      account.color,
      account.last4,
      account.openingBalance,
      account.isDefault,
      account.sortOrder,
      account.archivedAt
        ? makeUnixTimestampString(account.archivedAt.getTime())
        : null,
      makeUnixTimestampString(account.created.getTime()),
      makeUnixTimestampString(account.updated.getTime())
    );
  }

  public toAccountMoveModel(move: AccountMove): AccountMoveModel {
    return new AccountMoveModel(
      AccountMoveId(uuidBuffer.toString(move.id)),
      UserId(move.userId),
      move.fromAccountId
        ? AccountId(uuidBuffer.toString(move.fromAccountId))
        : null,
      move.toAccountId ? AccountId(uuidBuffer.toString(move.toAccountId)) : null,
      move.amount,
      makeUnixTimestampString(move.date.getTime()),
      move.note,
      makeUnixTimestampString(move.created.getTime()),
      makeUnixTimestampString(move.updated.getTime())
    );
  }

  public toInvestModel(invest: Invest): InvestModel {
    return new InvestModel(
      InvestId(uuidBuffer.toString(invest.id)),
      invest.name,
      invest.amount,
      invest.note,
      makeUnixTimestampString(invest.startDate.getTime()),
      invest.endDate ? makeUnixTimestampString(invest.endDate.getTime()) : null,
      invest.status === EInvestStatus.ACTIVE
        ? EInvestStatusEnum.Active
        : EInvestStatusEnum.Completed,
      invest.earned,
      makeUnixTimestampString(invest.created.getTime()),
      makeUnixTimestampString(invest.updated.getTime()),
      invest.accountId
        ? AccountId(uuidBuffer.toString(invest.accountId))
        : null
    );
  }

  public toCategoryModel(category: Category): CategoryModel {
    return new CategoryModel(
      CategoryId(uuidBuffer.toString(category.id)),
      category.name,
      category.icon,
      category.color,
      makeUnixTimestampString(category.created.getTime()),
      makeUnixTimestampString(category.updated.getTime()),
      category.userId ? UserId(category.userId) : null
    );
  }

  public toIncomeModel(
    income: Income & { category?: IncomeCategory | null }
  ): IncomeModel {
    const categoryModel =
      income.category && income.categoryId
        ? this.toIncomeCategoryModel(income.category)
        : null;

    return new IncomeModel(
      IncomeId(uuidBuffer.toString(income.id)),
      UserId(income.userId),
      income.amount,
      income.description,
      makeUnixTimestampString(income.date.getTime()),
      makeUnixTimestampString(income.updated.getTime()),
      makeUnixTimestampString(income.created.getTime()),
      income.categoryId
        ? IncomeCategoryId(uuidBuffer.toString(income.categoryId))
        : null,
      categoryModel,
      income.recurringRuleId
        ? RecurringRuleId(uuidBuffer.toString(income.recurringRuleId))
        : null,
      income.occurrenceDate
        ? makeUnixTimestampString(income.occurrenceDate.getTime())
        : null,
      income.accountId
        ? AccountId(uuidBuffer.toString(income.accountId))
        : null
    );
  }

  public toIncomeCategoryModel(category: IncomeCategory): IncomeCategoryModel {
    return new IncomeCategoryModel(
      IncomeCategoryId(uuidBuffer.toString(category.id)),
      category.name,
      category.icon,
      category.color,
      category.userId ? UserId(category.userId) : null,
      makeUnixTimestampString(category.created.getTime()),
      makeUnixTimestampString(category.updated.getTime())
    );
  }
}

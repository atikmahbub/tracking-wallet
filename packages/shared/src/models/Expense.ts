import {
  RecurringRuleId,
  UnixTimeStampString,
  ExpenseId,
  UserId,
  CategoryId,
  SavingsGoalId,
  AccountId,
} from "@shared/primitives";
import { CategoryModel } from "@shared/models/Category";

export class NewExpense {
  constructor(
    public date: UnixTimeStampString,
    public amount: number,
    public description: string | null
  ) {}
}

export class ExpenseModel extends NewExpense {
  constructor(
    public id: ExpenseId,
    public userId: UserId,
    amount: number,
    description: string | null,
    date: UnixTimeStampString,
    public updated: UnixTimeStampString,
    public created: UnixTimeStampString,
    public categoryId: CategoryId | null = null,
    public category: CategoryModel | null = null,
    // Set when a recurring rule generated this entry.
    public recurringRuleId: RecurringRuleId | null = null,
    public occurrenceDate: UnixTimeStampString | null = null,
    // Set when the money came out of a savings goal.
    public savingsGoalId: SavingsGoalId | null = null,
    // The account it was paid from, when accounts are on.
    public accountId: AccountId | null = null
  ) {
    super(date, amount, description);
  }
}

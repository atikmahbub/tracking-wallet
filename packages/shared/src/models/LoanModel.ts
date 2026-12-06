import { LoanType } from "@shared/enums";
import { AccountId, UnixTimeStampString, LoanId, UserId } from "@shared/primitives";

export class NewLoan {
  constructor(
    public name: string,
    public amount: number,
    public note: string | null,
    public deadLine: UnixTimeStampString,
    public loanType: LoanType
  ) {}
}

export class LoanModel extends NewLoan {
  constructor(
    public id: LoanId,
    public userId: UserId,
    name: string,
    amount: number,
    note: string | null,
    deadLine: UnixTimeStampString | null,
    loanType: LoanType,
    public created: UnixTimeStampString,
    public updated: UnixTimeStampString,
    public settledAt: UnixTimeStampString | null = null,
    /** Borrowing counts as income and lending as expense; repayments the reverse. */
    public countInBalance: boolean = false,
    // Given: the account it was paid from. Taken: the account it went into.
    public accountId: AccountId | null = null
  ) {
    super(name, amount, note, deadLine, loanType);
  }
}

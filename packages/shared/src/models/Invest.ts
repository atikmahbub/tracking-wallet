import { EInvestStatus } from "@shared/enums";
import { AccountId, InvestId, UnixTimeStampString } from "@shared/primitives";

export class NewInvest {
  constructor(
    public name: string,
    public amount: number,
    public note: string,
    public startDate: UnixTimeStampString,
    public endDate: UnixTimeStampString | null,
    public status: EInvestStatus
  ) {}
}

export class InvestModel extends NewInvest {
  constructor(
    public id: InvestId,
    name: string,
    amount: number,
    note: string,
    startDate: UnixTimeStampString,
    endDate: UnixTimeStampString | null,
    status: EInvestStatus,
    public earned: number | null,
    public created: UnixTimeStampString,
    public updated: UnixTimeStampString,
    // The account the money came out of.
    public accountId: AccountId | null = null
  ) {
    super(name, amount, note, startDate, endDate, status);
  }
}

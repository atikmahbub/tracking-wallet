import { UnixTimeStampString, URLString, UserId } from "@shared/primitives";

export class NewUser {
  constructor(
    public name: string,
    public email: string,
    public userId: UserId,
    public profilePicture: URLString
  ) {}
}

export class UserModel extends NewUser {
  constructor(
    userId: UserId,
    name: string,
    email: string,
    profilePicture: URLString,
    public created: UnixTimeStampString,
    public updated: UnixTimeStampString,
    public carryOverEnabled: boolean = false,
    // Track balances per account (cash, bKash, bank). Off by default.
    public accountsEnabled: boolean = false
  ) {
    super(name, email, userId, profilePicture);
  }
}

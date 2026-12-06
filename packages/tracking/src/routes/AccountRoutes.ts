import { AccountController } from "@tracking/controllers/AccountController";
import { AccountMoveController } from "@tracking/controllers/AccountMoveController";
import { Router } from "express";

class AccountRoutes {
  constructor(
    private accountController: AccountController,
    private moveController: AccountMoveController
  ) {}

  public registerAccountRoutes(): Router {
    const router = Router();
    const a = this.accountController;
    const m = this.moveController;

    router.post("/account/add", a.addAccount.bind(a));
    router.get("/account/:userId", a.getAccountsByUserId.bind(a));
    router.put("/account/:id", a.updateAccount.bind(a));
    router.delete("/account/:id", a.deleteAccount.bind(a));

    router.post("/account-move/add", m.addAccountMove.bind(m));
    router.get("/account-move/:userId", m.getAccountMovesByUserId.bind(m));
    router.put("/account-move/:id", m.updateAccountMove.bind(m));
    router.delete("/account-move/:id", m.deleteAccountMove.bind(m));

    return router;
  }
}

export default AccountRoutes;

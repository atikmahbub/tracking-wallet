import { prisma, resetDb, USER_A, USER_B } from "./helpers";
import request from "supertest";
import app from "@tracking/app";

const NOW = String(Math.floor(Date.now() / 1000));

const addAccount = (body: object = {}) =>
  request(app)
    .post("/api/v0/account/add")
    .send({ userId: USER_A, name: "bKash", type: "wallet", color: "#E2136E", openingBalance: 18450, ...body });

const addMove = (body: object) =>
  request(app).post("/api/v0/account-move/add").send({ userId: USER_A, amount: 5000, date: NOW, ...body });

const changes = (since?: number, userId = USER_A) =>
  request(app)
    .get("/api/v0/sync/changes")
    .query(since != null ? { userId, since } : { userId });

describe("accounts", () => {
  beforeEach(() => resetDb());
  afterAll(() => prisma.$disconnect());

  describe("setting", () => {
    it("is off by default and can be turned on", async () => {
      const on = await request(app).put(`/api/v0/user/${USER_A}`).send({ accountsEnabled: true });
      expect(on.status).toBe(200);
      expect(on.body.accountsEnabled).toBe(true);
      const bad = await request(app).put(`/api/v0/user/${USER_A}`).send({ accountsEnabled: "yes" });
      expect(bad.status).toBe(400);
    });
  });

  describe("account", () => {
    it("creates an account with defaults", async () => {
      const res = await addAccount({ last4: "4821" });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: USER_A, name: "bKash", type: "wallet", color: "#E2136E",
        last4: "4821", openingBalance: 18450, isDefault: false, sortOrder: 0, archivedAt: null,
      });
    });

    it("rejects a bad type, last4 or balance", async () => {
      expect((await addAccount({ type: "crypto" })).status).toBe(400);
      expect((await addAccount({ last4: "12" })).status).toBe(400);
      expect((await addAccount({ openingBalance: "abc" })).status).toBe(400);
    });

    it("allows a negative opening balance (a card)", async () => {
      const res = await addAccount({ type: "card", openingBalance: -2000 });
      expect(res.status).toBe(201);
      expect(res.body.openingBalance).toBe(-2000);
    });

    it("keeps one default per user", async () => {
      const a = (await addAccount({ isDefault: true })).body;
      const b = (await addAccount({ name: "Cash", type: "cash", isDefault: true })).body;
      const list = (await request(app).get(`/api/v0/account/${USER_A}`)).body;
      expect(list.find((x: any) => x.id === a.id).isDefault).toBe(false);
      expect(list.find((x: any) => x.id === b.id).isDefault).toBe(true);

      await request(app).put(`/api/v0/account/${a.id}`).send({ userId: USER_A, isDefault: true });
      const after = (await request(app).get(`/api/v0/account/${USER_A}`)).body;
      expect(after.filter((x: any) => x.isDefault).map((x: any) => x.id)).toEqual([a.id]);
    });

    it("updates and clears last4", async () => {
      const a = (await addAccount({ last4: "1111" })).body;
      const res = await request(app)
        .put(`/api/v0/account/${a.id}`)
        .send({ userId: USER_A, name: "bKash personal", last4: null, archivedAt: NOW });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: "bKash personal", last4: null });
      expect(res.body.archivedAt).not.toBeNull();
    });

    it("does not let another user change or delete it", async () => {
      const a = (await addAccount()).body;
      expect((await request(app).put(`/api/v0/account/${a.id}`).send({ userId: USER_B, name: "x" })).status).toBe(401);
      expect((await request(app).delete(`/api/v0/account/${a.id}`).query({ userId: USER_B })).status).toBe(401);
    });
  });

  describe("entries", () => {
    it("tags an expense, income, loan and investment with an account", async () => {
      const acc = (await addAccount()).body;
      const expense = await request(app).post("/api/v0/expense/add")
        .send({ userId: USER_A, amount: 157, date: NOW, description: "Pharmacy", accountId: acc.id });
      expect(expense.status).toBe(201);
      expect(expense.body.accountId).toBe(acc.id);

      const income = await request(app).post("/api/v0/income/add")
        .send({ userId: USER_A, amount: 28000, date: NOW, accountId: acc.id });
      expect(income.body.accountId).toBe(acc.id);

      const loan = await request(app).post("/api/v0/loan/add")
        .send({ userId: USER_A, name: "Rafi", amount: 5000, deadLine: NOW, loanType: 1, note: null, accountId: acc.id });
      expect(loan.body.accountId).toBe(acc.id);

      const invest = await request(app).post("/api/v0/invest/add")
        .send({ userId: USER_A, name: "Gold", amount: 25000, note: "-", startDate: NOW, accountId: acc.id });
      expect(invest.body.accountId).toBe(acc.id);
    });

    it("leaves accountId alone on update unless sent, and clears it on null", async () => {
      const acc = (await addAccount()).body;
      const e = (await request(app).post("/api/v0/expense/add")
        .send({ userId: USER_A, amount: 100, date: NOW, accountId: acc.id })).body;
      const kept = await request(app).put(`/api/v0/expense/${e.id}`).send({ amount: 120 });
      expect(kept.body.accountId).toBe(acc.id);
      const cleared = await request(app).put(`/api/v0/expense/${e.id}`).send({ accountId: null });
      expect(cleared.body.accountId).toBeNull();
    });

    it("rejects another user's account", async () => {
      const theirs = (await addAccount({ userId: USER_B })).body;
      const res = await request(app).post("/api/v0/expense/add")
        .send({ userId: USER_A, amount: 100, date: NOW, accountId: theirs.id });
      expect(res.status).toBe(404);
      const loan = (await request(app).post("/api/v0/loan/add")
        .send({ userId: USER_A, name: "R", amount: 1, deadLine: NOW, loanType: 1, note: null })).body;
      const upd = await request(app).put(`/api/v0/loan/${loan.id}`)
        .send({ name: "R", amount: 1, deadLine: NOW, accountId: theirs.id });
      expect(upd.status).toBe(404);
    });
  });

  describe("repayments and repeats", () => {
    it("tags a loan payment and a recurring rule, and clears them when the account goes", async () => {
      const acc = (await addAccount()).body;
      const loan = (await request(app).post("/api/v0/loan/add")
        .send({ userId: USER_A, name: "Rafi", amount: 5000, deadLine: NOW, loanType: 1, note: null })).body;
      const pay = await request(app).post("/api/v0/loan-payment/add")
        .send({ userId: USER_A, loanId: loan.id, amount: 2000, date: NOW, accountId: acc.id });
      expect(pay.status).toBe(201);
      expect(pay.body.accountId).toBe(acc.id);

      const rule = await request(app).post("/api/v0/recurring-rule/add").send({
        userId: USER_A, type: "income", amount: 28000, description: "Salary",
        frequency: "monthly", startDate: NOW, accountId: acc.id,
      });
      expect(rule.status).toBe(201);
      expect(rule.body.accountId).toBe(acc.id);

      const kept = await request(app).put(`/api/v0/recurring-rule/${rule.body.id}`)
        .send({ userId: USER_A, amount: 30000 });
      expect(kept.body.accountId).toBe(acc.id);

      await request(app).delete(`/api/v0/account/${acc.id}`).query({ userId: USER_A });
      const after = await changes();
      expect(after.body.loanPayments[0].accountId).toBeNull();
      expect(after.body.recurringRules[0].accountId).toBeNull();
    });

    it("rejects another user's account on a payment", async () => {
      const theirs = (await addAccount({ userId: USER_B })).body;
      const loan = (await request(app).post("/api/v0/loan/add")
        .send({ userId: USER_A, name: "R", amount: 1, deadLine: NOW, loanType: 1, note: null })).body;
      const pay = await request(app).post("/api/v0/loan-payment/add")
        .send({ userId: USER_A, loanId: loan.id, amount: 1, date: NOW, accountId: theirs.id });
      expect(pay.status).toBe(404);
    });
  });

  describe("moves", () => {
    it("moves money between two accounts", async () => {
      const from = (await addAccount()).body;
      const to = (await addAccount({ name: "BRAC Bank", type: "bank" })).body;
      const res = await addMove({ fromAccountId: from.id, toAccountId: to.id, note: "To bank" });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ fromAccountId: from.id, toAccountId: to.id, amount: 5000, note: "To bank" });
    });

    it("records an adjustment with one side", async () => {
      const acc = (await addAccount()).body;
      expect((await addMove({ toAccountId: acc.id })).status).toBe(201);
      expect((await addMove({ fromAccountId: acc.id })).status).toBe(201);
    });

    it("rejects no side, the same account twice and a non-positive amount", async () => {
      const acc = (await addAccount()).body;
      expect((await addMove({})).status).toBe(400);
      expect((await addMove({ fromAccountId: acc.id, toAccountId: acc.id })).status).toBe(400);
      expect((await addMove({ toAccountId: acc.id, amount: 0 })).status).toBe(400);
    });

    it("will not clear the only side on update", async () => {
      const acc = (await addAccount()).body;
      const m = (await addMove({ toAccountId: acc.id })).body;
      const res = await request(app).put(`/api/v0/account-move/${m.id}`).send({ userId: USER_A, toAccountId: null });
      expect(res.status).toBe(400);
    });
  });

  describe("delete and sync", () => {
    it("deletes an account: moves go, entries stay unlinked, other devices hear about both", async () => {
      const acc = (await addAccount()).body;
      const other = (await addAccount({ name: "Cash", type: "cash" })).body;
      const move = (await addMove({ fromAccountId: acc.id, toAccountId: other.id })).body;
      const e = (await request(app).post("/api/v0/expense/add")
        .send({ userId: USER_A, amount: 100, date: NOW, accountId: acc.id })).body;

      const first = await changes();
      expect(first.body.accounts).toHaveLength(2);
      expect(first.body.accountMoves).toHaveLength(1);

      const del = await request(app).delete(`/api/v0/account/${acc.id}`).query({ userId: USER_A });
      expect(del.status).toBe(200);

      const after = await changes(first.body.cursor);
      expect(after.body.deleted).toEqual(
        expect.arrayContaining([
          { entity: "account", id: acc.id },
          { entity: "accountMove", id: move.id },
        ])
      );
      const synced = after.body.expenses.find((x: any) => x.id === e.id);
      expect(synced.accountId).toBeNull();
    });

    it("deletes a move and tells other devices", async () => {
      const acc = (await addAccount()).body;
      const m = (await addMove({ toAccountId: acc.id })).body;
      const first = await changes();
      expect((await request(app).delete(`/api/v0/account-move/${m.id}`).query({ userId: USER_A })).status).toBe(200);
      const after = await changes(first.body.cursor);
      expect(after.body.deleted).toContainEqual({ entity: "accountMove", id: m.id });
    });

    it("deletes a user who has accounts", async () => {
      const acc = (await addAccount()).body;
      await addMove({ toAccountId: acc.id });
      const res = await request(app).delete(`/api/v0/user/${USER_A}`);
      expect(res.status).toBe(200);
      expect(await prisma.account.count({ where: { userId: USER_A } })).toBe(0);
    });
  });
});

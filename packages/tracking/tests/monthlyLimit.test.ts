import { prisma, resetDb, USER_A } from "./helpers";
import request from "supertest";
import app from "@tracking/app";

const addLimit = (body: object = {}) =>
  request(app)
    .post("/api/v0/monthly-limit/add")
    .send({ userId: USER_A, month: 12, year: 2026, limit: 70000, ...body });

describe("monthly limit repeat", () => {
  beforeEach(() => resetDb());
  afterAll(() => prisma.$disconnect());

  it("is off by default", async () => {
    const res = await addLimit();
    expect(res.status).toBe(201);
    expect(res.body.repeat).toBe(false);
  });

  it("can be created with repeat on and read back", async () => {
    const res = await addLimit({ repeat: true });
    expect(res.body.repeat).toBe(true);
    const got = await request(app)
      .get(`/api/v0/monthly-limit/${USER_A}`)
      .query({ month: 12, year: 2026 });
    expect(got.body).toMatchObject({ limit: 70000, repeat: true });
  });

  it("can be switched on and off by an update, and leaves it alone when not sent", async () => {
    const created = await addLimit();
    const on = await request(app)
      .put(`/api/v0/monthly-limit/${created.body.id}`)
      .send({ limit: 60000, repeat: true });
    expect(on.body).toMatchObject({ limit: 60000, repeat: true });

    const same = await request(app)
      .put(`/api/v0/monthly-limit/${created.body.id}`)
      .send({ limit: 65000 });
    expect(same.body).toMatchObject({ limit: 65000, repeat: true });

    const off = await request(app)
      .put(`/api/v0/monthly-limit/${created.body.id}`)
      .send({ limit: 65000, repeat: false });
    expect(off.body.repeat).toBe(false);
  });

  it("comes through the sync changes feed", async () => {
    await addLimit({ repeat: true });
    const res = await request(app)
      .get("/api/v0/sync/changes")
      .query({ userId: USER_A });
    expect(res.body.monthlyLimits[0]).toMatchObject({ limit: 70000, repeat: true });
  });
});

import { jest } from "@jest/globals";
import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";
import { authHeader } from "../helpers/auth.js";

describe("/metrics", () => {
  const auth = authHeader();
  const originalFetch = global.fetch;

  beforeEach(() => {
    prisma.customer.count.mockResolvedValue(2);
    prisma.transaction.count.mockResolvedValue(5);
    prisma.transaction.aggregate.mockImplementation(async ({ where }) => ({
      _sum: { totalAmount: where.type === "VENDA" ? 1000 : 400 },
    }));
    prisma.productMovement.groupBy.mockResolvedValue([{ productId: "p1", _sum: { quantity: 8 } }]);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    delete process.env.GROQ_API_KEY;
  });

  it("GET /metrics retorna as métricas consolidadas", async () => {
    const res = await request(app).get("/metrics").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalCustomers: 2,
      totalTransactions: 5,
      totalSale: 1000,
      totalPurchase: 400,
      profit: 600,
      topProduct: { productId: "p1", quantitySold: 8 },
    });
  });

  it("GET /metrics/analyze retorna 503 sem GROQ_API_KEY", async () => {
    const res = await request(app).get("/metrics/analyze").set("Authorization", auth);

    expect(res.status).toBe(503);
    expect(res.body.error).toContain("GROQ_API_KEY");
  });

  it("GET /metrics/analyze retorna a análise da Groq", async () => {
    process.env.GROQ_API_KEY = "key";
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: "Aumente o ticket médio." } }] }),
    });

    const res = await request(app).get("/metrics/analyze").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ analysis: "Aumente o ticket médio." });
  });

  it("GET /metrics/analyze retorna 502 quando a Groq falha", async () => {
    process.env.GROQ_API_KEY = "key";
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });

    const res = await request(app).get("/metrics/analyze").set("Authorization", auth);

    expect(res.status).toBe(502);
  });
});

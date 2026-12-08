import { jest } from "@jest/globals";
import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";
import { publish } from "../../src/messaging/rabbitmq.js";
import { authHeader, USER_ID } from "../helpers/auth.js";

jest.mock("../../src/messaging/rabbitmq.js", () => ({ publish: jest.fn() }));

const PRODUCT_ID = "22222222-2222-4222-8222-222222222222";
const CUSTOMER_ID = "33333333-3333-4333-8333-333333333333";

describe("/transactions", () => {
  const auth = authHeader();

  beforeEach(() => {
    prisma.transaction.create.mockImplementation(async ({ data }) => ({ id: "t1", ...data }));
    prisma.productMovement.createMany.mockResolvedValue({ count: 1 });
  });

  it("GET /transactions lista as transações do usuário", async () => {
    prisma.transaction.findMany.mockResolvedValue([{ id: "t1" }]);

    const res = await request(app).get("/transactions").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(prisma.transaction.findMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
  });

  it("GET /transactions/:id retorna 404 quando não existe", async () => {
    prisma.transaction.findFirst.mockResolvedValue(null);

    const res = await request(app).get("/transactions/t1").set("Authorization", auth);

    expect(res.status).toBe(404);
  });

  it("POST /transactions cria uma compra (201)", async () => {
    const res = await request(app)
      .post("/transactions")
      .set("Authorization", auth)
      .send({ type: "COMPRA", items: [{ productId: PRODUCT_ID, quantity: 3, unitPrice: 2 }] });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Transação criada com sucesso!");
    expect(res.body.transaction).toEqual(
      expect.objectContaining({ id: "t1", type: "COMPRA", totalAmount: 6, userId: USER_ID })
    );
    expect(publish).toHaveBeenCalledWith("transaction.created", expect.objectContaining({ id: "t1" }));
  });

  it("POST /transactions cria uma venda quando o cliente existe", async () => {
    prisma.customer.findFirst.mockResolvedValue({ id: CUSTOMER_ID });

    const res = await request(app)
      .post("/transactions")
      .set("Authorization", auth)
      .send({
        type: "VENDA",
        customerId: CUSTOMER_ID,
        items: [{ productId: PRODUCT_ID, quantity: 1, unitPrice: 10 }],
      });

    expect(res.status).toBe(201);
    expect(prisma.customer.findFirst).toHaveBeenCalledWith({ where: { id: CUSTOMER_ID, userId: USER_ID } });
  });

  it("POST /transactions retorna 400 com os erros de validação do zod", async () => {
    const res = await request(app)
      .post("/transactions")
      .set("Authorization", auth)
      .send({ type: "TROCA", items: [] });

    expect(res.status).toBe(400);
    expect(Array.isArray(res.body.error)).toBe(true);
    expect(res.body.error.length).toBeGreaterThan(0);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("POST /transactions retorna 422 para venda sem cliente", async () => {
    const res = await request(app)
      .post("/transactions")
      .set("Authorization", auth)
      .send({ type: "VENDA", items: [{ productId: PRODUCT_ID, quantity: 1, unitPrice: 10 }] });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ error: "Para venda é necessário o cliente.", name: "BusinessRuleError" });
  });

  it("POST /transactions retorna 404 quando o cliente da venda não existe", async () => {
    prisma.customer.findFirst.mockResolvedValue(null);

    const res = await request(app)
      .post("/transactions")
      .set("Authorization", auth)
      .send({
        type: "VENDA",
        customerId: CUSTOMER_ID,
        items: [{ productId: PRODUCT_ID, quantity: 1, unitPrice: 10 }],
      });

    expect(res.status).toBe(404);
    expect(prisma.transaction.create).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });
});

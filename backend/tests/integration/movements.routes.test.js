import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";
import { authHeader, USER_ID } from "../helpers/auth.js";

describe("/movements", () => {
  const auth = authHeader();

  it("GET /movements lista somente as movimentações do usuário autenticado", async () => {
    prisma.productMovement.findMany.mockResolvedValue([{ id: "m1" }]);

    const res = await request(app).get("/movements").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(prisma.productMovement.findMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
  });

  it("GET /movements/:productId retorna as movimentações do produto", async () => {
    prisma.product.findFirst.mockResolvedValue({ id: "p1" });
    prisma.productMovement.findMany.mockResolvedValue([{ id: "m1" }]);

    const res = await request(app).get("/movements/p1").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "m1" }]);
  });

  it("GET /movements/:productId retorna 404 quando o produto não existe", async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    const res = await request(app).get("/movements/p1").set("Authorization", auth);

    expect(res.status).toBe(404);
    expect(prisma.productMovement.findMany).not.toHaveBeenCalled();
  });
});

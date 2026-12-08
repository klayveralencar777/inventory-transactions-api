import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";
import { authHeader, USER_ID } from "../helpers/auth.js";

describe("/products", () => {
  const auth = authHeader();

  it("GET /products lista apenas os produtos do usuário autenticado", async () => {
    prisma.product.findMany.mockResolvedValue([{ id: "p1" }]);

    const res = await request(app).get("/products").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "p1" }]);
    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: { createdAt: "desc" },
    });
  });

  it("GET /products/:id retorna 200 ou 404", async () => {
    prisma.product.findFirst.mockResolvedValueOnce({ id: "p1" }).mockResolvedValueOnce(null);

    const ok = await request(app).get("/products/p1").set("Authorization", auth);
    expect(ok.status).toBe(200);

    const notFound = await request(app).get("/products/p2").set("Authorization", auth);
    expect(notFound.status).toBe(404);
    expect(notFound.body.name).toBe("EntityNotFound");
  });

  it("POST /products cria vinculado ao usuário do token", async () => {
    prisma.product.create.mockResolvedValue({ id: "p1" });

    const res = await request(app)
      .post("/products")
      .set("Authorization", auth)
      .send({ name: "Caneta", description: "Azul" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ message: "Produto criado com sucesso!" });
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: { name: "Caneta", description: "Azul", userId: USER_ID },
    });
  });

  it("PUT /products/:id atualiza quando existe", async () => {
    prisma.product.findFirst.mockResolvedValue({ id: "p1" });
    prisma.product.update.mockResolvedValue({ id: "p1", name: "Lápis" });

    const res = await request(app).put("/products/p1").set("Authorization", auth).send({ name: "Lápis" });

    expect(res.status).toBe(200);
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: "p1", userId: USER_ID },
      data: { name: "Lápis" },
    });
  });

  it("PUT /products/:id retorna 404 quando não existe", async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    const res = await request(app).put("/products/p1").set("Authorization", auth).send({ name: "X" });

    expect(res.status).toBe(404);
    expect(prisma.product.update).not.toHaveBeenCalled();
  });

  it("DELETE /products/:id retorna 204", async () => {
    prisma.product.findFirst.mockResolvedValue({ id: "p1" });
    prisma.product.delete.mockResolvedValue({ id: "p1" });

    const res = await request(app).delete("/products/p1").set("Authorization", auth);

    expect(res.status).toBe(204);
    expect(prisma.product.delete).toHaveBeenCalledWith({ where: { id: "p1", userId: USER_ID } });
  });

  it("DELETE /products/:id retorna 404 quando não existe", async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    const res = await request(app).delete("/products/p1").set("Authorization", auth);

    expect(res.status).toBe(404);
    expect(prisma.product.delete).not.toHaveBeenCalled();
  });
});

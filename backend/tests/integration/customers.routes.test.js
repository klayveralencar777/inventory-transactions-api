import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";
import { authHeader, USER_ID } from "../helpers/auth.js";

describe("/customers", () => {
  const auth = authHeader();

  it("GET /customers lista os clientes do usuário", async () => {
    prisma.customer.findMany.mockResolvedValue([{ id: "c1" }]);

    const res = await request(app).get("/customers").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "c1" }]);
  });

  it("GET /customers/email/:email busca por email (não é capturada por /:id)", async () => {
    prisma.customer.findFirst.mockResolvedValue({ id: "c1", email: "c@c.com" });

    const res = await request(app).get("/customers/email/c@c.com").set("Authorization", auth);

    expect(res.status).toBe(200);
    expect(prisma.customer.findFirst).toHaveBeenCalledWith({ where: { email: "c@c.com", userId: USER_ID } });
  });

  it("GET /customers/:id retorna 404 quando não existe", async () => {
    prisma.customer.findFirst.mockResolvedValue(null);

    const res = await request(app).get("/customers/c1").set("Authorization", auth);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Cliente não encontrado com o id c1", name: "EntityNotFound" });
  });

  it("POST /customers cria o cliente", async () => {
    prisma.customer.findFirst.mockResolvedValue(null);
    prisma.customer.create.mockResolvedValue({ id: "c1" });

    const res = await request(app)
      .post("/customers")
      .set("Authorization", auth)
      .send({ name: "João", email: "joao@mail.com" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ message: "Cliente criado com sucesso!" });
    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: { name: "João", email: "joao@mail.com", userId: USER_ID },
    });
  });

  it("POST /customers retorna 409 para email duplicado", async () => {
    prisma.customer.findFirst.mockResolvedValue({ id: "outro" });

    const res = await request(app)
      .post("/customers")
      .set("Authorization", auth)
      .send({ name: "João", email: "joao@mail.com" });

    expect(res.status).toBe(409);
    expect(res.body.name).toBe("EmailAlreadyExists");
  });

  it("PUT /customers/:id atualiza e retorna o cliente", async () => {
    prisma.customer.findFirst.mockResolvedValue({ id: "c1", email: "joao@mail.com" });
    prisma.customer.update.mockResolvedValue({ id: "c1", name: "João Silva" });

    const res = await request(app)
      .put("/customers/c1")
      .set("Authorization", auth)
      .send({ name: "João Silva" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: "c1", name: "João Silva" });
  });

  it("DELETE /customers/:id retorna 204", async () => {
    prisma.customer.findFirst.mockResolvedValue({ id: "c1" });
    prisma.customer.delete.mockResolvedValue({ id: "c1" });

    const res = await request(app).delete("/customers/c1").set("Authorization", auth);

    expect(res.status).toBe(204);
  });
});

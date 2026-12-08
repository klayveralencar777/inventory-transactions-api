import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";

describe("/users", () => {
  it("GET /users lista usuários", async () => {
    prisma.user.findMany.mockResolvedValue([{ id: "u1" }]);

    const res = await request(app).get("/users");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "u1" }]);
  });

  it("GET /users/:id retorna 200 ou 404", async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ id: "u1" }).mockResolvedValueOnce(null);

    const ok = await request(app).get("/users/u1");
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ id: "u1" });

    const notFound = await request(app).get("/users/u2");
    expect(notFound.status).toBe(404);
    expect(notFound.body).toEqual({ error: "Usuário não encontrado com o id u2", name: "EntityNotFound" });
  });

  describe("POST /users", () => {
    const body = { name: "Ana", email: "ana@mail.com", password: "123456" };

    it("201 cria o usuário com senha criptografada", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(async ({ data }) => ({ id: "u1", ...data }));

      const res = await request(app).post("/users").send(body);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ message: "Conta criada com sucesso!" });
      const { data } = prisma.user.create.mock.calls[0][0];
      expect(data.password).not.toBe("123456");
      expect(data.password).toMatch(/^\$2[aby]\$/);
    });

    it("409 quando o email já existe", async () => {
      prisma.user.findUnique.mockResolvedValue({ id: "u1" });

      const res = await request(app).post("/users").send(body);

      expect(res.status).toBe(409);
      expect(res.body.name).toBe("EmailAlreadyExists");
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });
});

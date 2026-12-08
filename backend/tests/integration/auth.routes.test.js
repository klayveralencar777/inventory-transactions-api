import request from "supertest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import app from "../../src/app.js";
import { prisma } from "../../src/database/prisma.js";

describe("POST /auth/login", () => {
  let user;

  beforeAll(async () => {
    user = { id: "u1", name: "Ana", email: "ana@mail.com", password: await bcrypt.hash("123456", 4) };
  });

  it("200 e token com credenciais corretas", async () => {
    prisma.user.findUnique.mockResolvedValue(user);

    const res = await request(app).post("/auth/login").send({ email: user.email, password: "123456" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: "Ana", email: "ana@mail.com", userId: "u1", token: expect.any(String) });
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).id).toBe("u1");
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: "ana@mail.com" } });
  });

  it("401 com senha incorreta", async () => {
    prisma.user.findUnique.mockResolvedValue(user);

    const res = await request(app).post("/auth/login").send({ email: user.email, password: "errada" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: expect.any(String), name: "UnauthorizedError" });
  });

  it("401 sem email ou senha", async () => {
    const res = await request(app).post("/auth/login").send({ email: user.email });

    expect(res.status).toBe(401);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("404 quando o usuário não existe", async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const res = await request(app).post("/auth/login").send({ email: "x@x.com", password: "123" });

    expect(res.status).toBe(404);
    expect(res.body.name).toBe("EntityNotFound");
  });
});

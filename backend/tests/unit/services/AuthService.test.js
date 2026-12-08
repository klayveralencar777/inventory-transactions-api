import { jest } from "@jest/globals";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AuthService } from "../../../src/auth/AuthService.js";
import { EntityNotFound, UnauthorizedError } from "../../../src/exceptions/Exceptions.js";

describe("AuthService", () => {
  let service;
  let user;

  beforeAll(async () => {
    user = {
      id: "user-1",
      name: "Ana",
      email: "ana@mail.com",
      password: await bcrypt.hash("senha-correta", 4),
    };
  });

  beforeEach(() => {
    service = new AuthService();
    service.userService = { findUserByEmail: jest.fn().mockResolvedValue(user) };
  });

  it.each([
    [{ email: "", password: "x" }],
    [{ email: "a@a.com", password: "" }],
    [{}],
  ])("lança UnauthorizedError quando faltam credenciais (%o)", async (credentials) => {
    await expect(service.login(credentials)).rejects.toBeInstanceOf(UnauthorizedError);
    expect(service.userService.findUserByEmail).not.toHaveBeenCalled();
  });

  it("lança UnauthorizedError quando a senha está incorreta", async () => {
    await expect(
      service.login({ email: user.email, password: "errada" })
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("propaga o erro quando o usuário não existe", async () => {
    service.userService.findUserByEmail.mockRejectedValue(new EntityNotFound("não encontrado"));
    await expect(
      service.login({ email: "x@x.com", password: "123" })
    ).rejects.toBeInstanceOf(EntityNotFound);
  });

  it("retorna os dados do usuário e um JWT válido", async () => {
    const result = await service.login({ email: user.email, password: "senha-correta" });

    expect(result).toEqual({
      name: "Ana",
      email: "ana@mail.com",
      userId: "user-1",
      token: expect.any(String),
    });
    expect(result).not.toHaveProperty("password");

    const payload = jwt.verify(result.token, process.env.JWT_SECRET);
    expect(payload.id).toBe("user-1");
    expect(payload.exp - payload.iat).toBe(3600);
  });
});

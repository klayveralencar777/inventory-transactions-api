import { jest } from "@jest/globals";
import bcrypt from "bcrypt";
import { UserService } from "../../../src/service/UserService.js";
import { EmailAlreadyExists, EntityNotFound } from "../../../src/exceptions/Exceptions.js";

describe("UserService", () => {
  let service;
  let repo;

  beforeEach(() => {
    service = new UserService();
    repo = {
      find: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
    };
    service.userRepository = repo;
  });

  describe("findUser", () => {
    it("retorna todos os usuários", async () => {
      repo.find.mockResolvedValue([{ id: "1" }]);
      await expect(service.findUser()).resolves.toEqual([{ id: "1" }]);
    });
  });

  describe("findUserById", () => {
    it("retorna o usuário quando existe", async () => {
      repo.findById.mockResolvedValue({ id: "1" });
      await expect(service.findUserById("1")).resolves.toEqual({ id: "1" });
      expect(repo.findById).toHaveBeenCalledWith("1");
    });

    it("lança EntityNotFound quando não existe", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.findUserById("x")).rejects.toBeInstanceOf(EntityNotFound);
    });
  });

  describe("findUserByEmail", () => {
    it("retorna o usuário quando existe", async () => {
      repo.findByEmail.mockResolvedValue({ id: "1", email: "a@a.com" });
      await expect(service.findUserByEmail("a@a.com")).resolves.toEqual({ id: "1", email: "a@a.com" });
    });

    it("lança EntityNotFound quando não existe", async () => {
      repo.findByEmail.mockResolvedValue(null);
      await expect(service.findUserByEmail("a@a.com")).rejects.toThrow(
        "Usuário não encontrado com o email a@a.com"
      );
    });
  });

  describe("createUser", () => {
    const input = { name: "Ana", email: "ana@mail.com", password: "123456" };

    it("lança EmailAlreadyExists quando o email já está em uso", async () => {
      repo.findByEmail.mockResolvedValue({ id: "1" });

      await expect(service.createUser(input)).rejects.toBeInstanceOf(EmailAlreadyExists);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it("salva a senha com hash e não retorna a senha", async () => {
      repo.findByEmail.mockResolvedValue(null);
      repo.create.mockImplementation(async (data) => ({ id: "new", ...data }));

      const result = await service.createUser(input);

      const saved = repo.create.mock.calls[0][0];
      expect(saved.name).toBe("Ana");
      expect(saved.email).toBe("ana@mail.com");
      expect(saved.password).not.toBe("123456");
      await expect(bcrypt.compare("123456", saved.password)).resolves.toBe(true);

      expect(result).toEqual({ id: "new", name: "Ana", email: "ana@mail.com" });
      expect(result).not.toHaveProperty("password");
    });
  });
});

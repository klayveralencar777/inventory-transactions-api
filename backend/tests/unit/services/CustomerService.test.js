import { jest } from "@jest/globals";
import { CustomerService } from "../../../src/service/CustomerService.js";
import { EmailAlreadyExists, EntityNotFound } from "../../../src/exceptions/Exceptions.js";

const USER_ID = "user-1";

describe("CustomerService", () => {
  let service;
  let repo;

  beforeEach(() => {
    service = new CustomerService();
    repo = {
      find: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    service.customerRepository = repo;
  });

  it("findCustomers lista os clientes do usuário", async () => {
    repo.find.mockResolvedValue([{ id: "c1" }]);
    await expect(service.findCustomers(USER_ID)).resolves.toEqual([{ id: "c1" }]);
    expect(repo.find).toHaveBeenCalledWith(USER_ID);
  });

  describe("findCustomerById", () => {
    it("retorna o cliente", async () => {
      repo.findById.mockResolvedValue({ id: "c1" });
      await expect(service.findCustomerById("c1", USER_ID)).resolves.toEqual({ id: "c1" });
      expect(repo.findById).toHaveBeenCalledWith("c1", USER_ID);
    });

    it("lança EntityNotFound quando não encontra", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.findCustomerById("c1", USER_ID)).rejects.toBeInstanceOf(EntityNotFound);
    });
  });

  describe("findCustomerByEmail", () => {
    it("retorna o cliente", async () => {
      repo.findByEmail.mockResolvedValue({ id: "c1" });
      await expect(service.findCustomerByEmail("c@c.com", USER_ID)).resolves.toEqual({ id: "c1" });
    });

    it("lança EntityNotFound quando não encontra", async () => {
      repo.findByEmail.mockResolvedValue(null);
      await expect(service.findCustomerByEmail("c@c.com", USER_ID)).rejects.toBeInstanceOf(EntityNotFound);
    });
  });

  describe("createCustomer", () => {
    it("cria quando o email está livre", async () => {
      repo.findByEmail.mockResolvedValue(null);
      repo.create.mockResolvedValue({ id: "c1" });

      const data = { name: "João", email: "joao@mail.com" };
      await expect(service.createCustomer(data, USER_ID)).resolves.toEqual({ id: "c1" });
      expect(repo.findByEmail).toHaveBeenCalledWith("joao@mail.com", USER_ID);
      expect(repo.create).toHaveBeenCalledWith(data, USER_ID);
    });

    it("lança EmailAlreadyExists quando o email já existe para o usuário", async () => {
      repo.findByEmail.mockResolvedValue({ id: "outro" });

      await expect(
        service.createCustomer({ email: "joao@mail.com" }, USER_ID)
      ).rejects.toBeInstanceOf(EmailAlreadyExists);
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe("updateCustomer", () => {
    const existing = { id: "c1", email: "atual@mail.com" };

    it("lança EntityNotFound quando o cliente não existe", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.updateCustomer("c1", USER_ID, { name: "X" })).rejects.toBeInstanceOf(EntityNotFound);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it("não verifica email quando ele não muda", async () => {
      repo.findById.mockResolvedValue(existing);
      repo.update.mockResolvedValue({ ...existing, name: "Novo" });

      await service.updateCustomer("c1", USER_ID, { name: "Novo", email: "atual@mail.com" });

      expect(repo.findByEmail).not.toHaveBeenCalled();
      expect(repo.update).toHaveBeenCalledWith("c1", USER_ID, { name: "Novo", email: "atual@mail.com" });
    });

    it("atualiza quando o novo email está livre", async () => {
      repo.findById.mockResolvedValue(existing);
      repo.findByEmail.mockResolvedValue(null);
      repo.update.mockResolvedValue({ ...existing, email: "novo@mail.com" });

      const result = await service.updateCustomer("c1", USER_ID, { email: "novo@mail.com" });

      expect(result.email).toBe("novo@mail.com");
      expect(repo.findByEmail).toHaveBeenCalledWith("novo@mail.com", USER_ID);
    });

    it("lança EmailAlreadyExists quando o novo email pertence a outro cliente", async () => {
      repo.findById.mockResolvedValue(existing);
      repo.findByEmail.mockResolvedValue({ id: "c2" });

      await expect(
        service.updateCustomer("c1", USER_ID, { email: "ocupado@mail.com" })
      ).rejects.toBeInstanceOf(EmailAlreadyExists);
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  describe("deleteCustomer", () => {
    it("remove quando o cliente existe", async () => {
      repo.findById.mockResolvedValue({ id: "c1" });
      repo.delete.mockResolvedValue({ id: "c1" });

      await service.deleteCustomer("c1", USER_ID);
      expect(repo.delete).toHaveBeenCalledWith("c1", USER_ID);
    });

    it("lança EntityNotFound e não remove quando não existe", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.deleteCustomer("c1", USER_ID)).rejects.toBeInstanceOf(EntityNotFound);
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});

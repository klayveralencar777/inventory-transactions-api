import { jest } from "@jest/globals";
import { ProductService } from "../../../src/service/ProductService.js";
import { EntityNotFound } from "../../../src/exceptions/Exceptions.js";

const USER_ID = "user-1";

describe("ProductService", () => {
  let service;
  let repo;

  beforeEach(() => {
    service = new ProductService();
    repo = {
      find: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    service.productRepository = repo;
  });

  it("findProducts lista os produtos do usuário", async () => {
    repo.find.mockResolvedValue([{ id: "p1" }]);
    await expect(service.findProducts(USER_ID)).resolves.toEqual([{ id: "p1" }]);
    expect(repo.find).toHaveBeenCalledWith(USER_ID);
  });

  describe("findProductById", () => {
    it("retorna o produto", async () => {
      repo.findById.mockResolvedValue({ id: "p1" });
      await expect(service.findProductById("p1", USER_ID)).resolves.toEqual({ id: "p1" });
    });

    it("lança EntityNotFound quando não existe", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.findProductById("p1", USER_ID)).rejects.toThrow(
        "Produto não encontrado com o Id p1"
      );
    });
  });

  it("createProduct delega ao repositório", async () => {
    repo.create.mockResolvedValue({ id: "p1" });
    await expect(service.createProduct({ name: "Caneta" }, USER_ID)).resolves.toEqual({ id: "p1" });
    expect(repo.create).toHaveBeenCalledWith({ name: "Caneta" }, USER_ID);
  });

  describe("updateProduct", () => {
    it("atualiza quando existe", async () => {
      repo.findById.mockResolvedValue({ id: "p1" });
      repo.update.mockResolvedValue({ id: "p1", name: "Novo" });

      await expect(service.updateProduct("p1", USER_ID, { name: "Novo" })).resolves.toEqual({ id: "p1", name: "Novo" });
      expect(repo.update).toHaveBeenCalledWith("p1", USER_ID, { name: "Novo" });
    });

    it("não atualiza quando não existe", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.updateProduct("p1", USER_ID, {})).rejects.toBeInstanceOf(EntityNotFound);
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  describe("deleteProduct", () => {
    it("remove quando existe", async () => {
      repo.findById.mockResolvedValue({ id: "p1" });
      await service.deleteProduct("p1", USER_ID);
      expect(repo.delete).toHaveBeenCalledWith("p1", USER_ID);
    });

    it("não remove quando não existe", async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.deleteProduct("p1", USER_ID)).rejects.toBeInstanceOf(EntityNotFound);
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});

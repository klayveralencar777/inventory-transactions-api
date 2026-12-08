import { jest } from "@jest/globals";
import { ProductMovementService } from "../../../src/service/ProductMovementService.js";
import { EntityNotFound } from "../../../src/exceptions/Exceptions.js";

describe("ProductMovementService", () => {
  let service;

  beforeEach(() => {
    service = new ProductMovementService();
    service.productMovementRepo = {
      findAllMovements: jest.fn(),
      findByProduct: jest.fn(),
    };
    service.productService = { findProductById: jest.fn() };
  });

  it("findAllMovements filtra pelo usuário", async () => {
    service.productMovementRepo.findAllMovements.mockResolvedValue([{ id: "m1" }]);
    await expect(service.findAllMovements("user-1")).resolves.toEqual([{ id: "m1" }]);
    expect(service.productMovementRepo.findAllMovements).toHaveBeenCalledWith("user-1");
  });

  it("findMovementByProduct valida o produto antes de buscar", async () => {
    service.productService.findProductById.mockResolvedValue({ id: "p1" });
    service.productMovementRepo.findByProduct.mockResolvedValue([{ id: "m1" }]);

    await expect(service.findMovementByProduct("p1", "user-1")).resolves.toEqual([{ id: "m1" }]);
    expect(service.productService.findProductById).toHaveBeenCalledWith("p1", "user-1");
    expect(service.productMovementRepo.findByProduct).toHaveBeenCalledWith("p1", "user-1");
  });

  it("findMovementByProduct propaga EntityNotFound quando o produto não existe", async () => {
    service.productService.findProductById.mockRejectedValue(new EntityNotFound("x"));

    await expect(service.findMovementByProduct("p1", "user-1")).rejects.toBeInstanceOf(EntityNotFound);
    expect(service.productMovementRepo.findByProduct).not.toHaveBeenCalled();
  });
});

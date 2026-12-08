import { prisma } from "../../../src/database/prisma.js";
import { UserRepository } from "../../../src/repository/UserRepository.js";
import { ProductRepository } from "../../../src/repository/ProductRepository.js";
import { CustomerRepository } from "../../../src/repository/CustomerRepository.js";
import { TransactionRepository } from "../../../src/repository/TransactionRepository.js";
import { ProductMovementRepository } from "../../../src/repository/ProductMovementRepository.js";

const USER_ID = "user-1";

describe("UserRepository", () => {
  const repo = new UserRepository();

  it("find / findById / findByEmail / create", async () => {
    await repo.find();
    expect(prisma.user.findMany).toHaveBeenCalledWith();

    await repo.findById("1");
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: "1" } });

    await repo.findByEmail("a@a.com");
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: "a@a.com" } });

    await repo.create({ name: "A" });
    expect(prisma.user.create).toHaveBeenCalledWith({ data: { name: "A" } });
  });
});

describe("ProductRepository", () => {
  const repo = new ProductRepository();

  it("sempre filtra pelo userId", async () => {
    await repo.find(USER_ID);
    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: { createdAt: "desc" },
    });

    await repo.findById("p1", USER_ID);
    expect(prisma.product.findFirst).toHaveBeenCalledWith({ where: { id: "p1", userId: USER_ID } });

    await repo.create({ name: "Caneta" }, USER_ID);
    expect(prisma.product.create).toHaveBeenCalledWith({ data: { name: "Caneta", userId: USER_ID } });

    await repo.update("p1", USER_ID, { name: "Lápis" });
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: "p1", userId: USER_ID },
      data: { name: "Lápis" },
    });

    await repo.delete("p1", USER_ID);
    expect(prisma.product.delete).toHaveBeenCalledWith({ where: { id: "p1", userId: USER_ID } });
  });

  it("o userId do token sobrescreve um userId enviado no body", async () => {
    await repo.create({ name: "Caneta", userId: "outro-usuario" }, USER_ID);
    expect(prisma.product.create).toHaveBeenCalledWith({ data: { name: "Caneta", userId: USER_ID } });
  });
});

describe("CustomerRepository", () => {
  const repo = new CustomerRepository();

  it("sempre filtra pelo userId", async () => {
    await repo.find(USER_ID);
    expect(prisma.customer.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: { createdAt: "desc" },
    });

    await repo.findById("c1", USER_ID);
    expect(prisma.customer.findFirst).toHaveBeenCalledWith({ where: { id: "c1", userId: USER_ID } });

    await repo.findByEmail("c@c.com", USER_ID);
    expect(prisma.customer.findFirst).toHaveBeenCalledWith({ where: { email: "c@c.com", userId: USER_ID } });

    await repo.create({ name: "João", userId: "outro" }, USER_ID);
    expect(prisma.customer.create).toHaveBeenCalledWith({ data: { name: "João", userId: USER_ID } });

    await repo.update("c1", USER_ID, { name: "Maria" });
    expect(prisma.customer.update).toHaveBeenCalledWith({
      where: { id: "c1", userId: USER_ID },
      data: { name: "Maria" },
    });

    await repo.delete("c1", USER_ID);
    expect(prisma.customer.delete).toHaveBeenCalledWith({ where: { id: "c1", userId: USER_ID } });
  });
});

describe("TransactionRepository", () => {
  it("usa o client recebido no construtor (permite usar o tx do $transaction)", async () => {
    const repo = new TransactionRepository(prisma);

    await repo.find(USER_ID);
    expect(prisma.transaction.findMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });

    await repo.findById("t1", USER_ID);
    expect(prisma.transaction.findFirst).toHaveBeenCalledWith({
      where: { id: "t1", userId: USER_ID },
      include: { movements: true },
    });

    await repo.create({ type: "COMPRA" });
    expect(prisma.transaction.create).toHaveBeenCalledWith({ data: { type: "COMPRA" } });
  });
});

describe("ProductMovementRepository", () => {
  it("createMany / findByProduct / findAllMovements", async () => {
    const repo = new ProductMovementRepository(prisma);

    await repo.createMany([{ productId: "p1" }]);
    expect(prisma.productMovement.createMany).toHaveBeenCalledWith({ data: [{ productId: "p1" }] });

    await repo.findByProduct("p1", USER_ID);
    expect(prisma.productMovement.findMany).toHaveBeenCalledWith({
      where: { productId: "p1", userId: USER_ID },
      orderBy: { createdAt: "desc" },
    });

    await repo.findAllMovements(USER_ID);
    expect(prisma.productMovement.findMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
  });
});

import { prisma } from "../../../src/database/prisma.js";
import { MetricsRepository } from "../../../src/repository/MetricsRepository.js";

const USER_ID = "user-1";

describe("MetricsRepository", () => {
  const repo = new MetricsRepository();

  it("conta clientes e transações do usuário", async () => {
    prisma.customer.count.mockResolvedValue(4);
    prisma.transaction.count.mockResolvedValue(9);

    await expect(repo.countCustomers(USER_ID)).resolves.toBe(4);
    await expect(repo.countTransactions(USER_ID)).resolves.toBe(9);
    expect(prisma.customer.count).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    expect(prisma.transaction.count).toHaveBeenCalledWith({ where: { userId: USER_ID } });
  });

  it("soma vendas e compras separadamente", async () => {
    prisma.transaction.aggregate.mockImplementation(async ({ where }) => ({
      _sum: { totalAmount: where.type === "VENDA" ? 300 : 120 },
    }));

    await expect(repo.findTotalSales(USER_ID)).resolves.toBe(300);
    await expect(repo.findTotalPurchase(USER_ID)).resolves.toBe(120);
    expect(prisma.transaction.aggregate).toHaveBeenCalledWith({
      where: { userId: USER_ID, type: "VENDA" },
      _sum: { totalAmount: true },
    });
  });

  it("retorna 0 quando não há transações", async () => {
    prisma.transaction.aggregate.mockResolvedValue({ _sum: { totalAmount: null }, _avg: { totalAmount: null } });

    await expect(repo.findTotalSales(USER_ID)).resolves.toBe(0);
    await expect(repo.findTotalPurchase(USER_ID)).resolves.toBe(0);
    await expect(repo.getAverageTicket(USER_ID)).resolves.toBe(0);
  });

  it("calcula o lucro como vendas - compras", async () => {
    prisma.transaction.aggregate.mockImplementation(async ({ where }) => ({
      _sum: { totalAmount: where.type === "VENDA" ? 300 : 120 },
    }));

    await expect(repo.findProfit(USER_ID)).resolves.toBe(180);
  });

  it("retorna o ticket médio das vendas", async () => {
    prisma.transaction.aggregate.mockResolvedValue({ _avg: { totalAmount: 42.5 } });

    await expect(repo.getAverageTicket(USER_ID)).resolves.toBe(42.5);
    expect(prisma.transaction.aggregate).toHaveBeenCalledWith({
      where: { userId: USER_ID, type: "VENDA" },
      _avg: { totalAmount: true },
    });
  });

  describe("topProduct", () => {
    it("retorna o produto com mais saídas", async () => {
      prisma.productMovement.groupBy.mockResolvedValue([{ productId: "p1", _sum: { quantity: 15 } }]);

      await expect(repo.topProduct(USER_ID)).resolves.toEqual({ productId: "p1", quantitySold: 15 });
      expect(prisma.productMovement.groupBy).toHaveBeenCalledWith({
        by: ["productId"],
        where: { userId: USER_ID, type: "SAIDA" },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 1,
      });
    });

    it("retorna null quando não há vendas", async () => {
      prisma.productMovement.groupBy.mockResolvedValue([]);
      await expect(repo.topProduct(USER_ID)).resolves.toBeNull();
    });
  });
});

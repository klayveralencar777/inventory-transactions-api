import { jest } from "@jest/globals";
import { MetricsService } from "../../../src/service/MetricsService.js";

describe("MetricsService", () => {
  it("agrega todas as métricas do usuário", async () => {
    const service = new MetricsService();
    service.metricsRepository = {
      countCustomers: jest.fn().mockResolvedValue(3),
      countTransactions: jest.fn().mockResolvedValue(10),
      findTotalSales: jest.fn().mockResolvedValue(500),
      findTotalPurchase: jest.fn().mockResolvedValue(200),
      findProfit: jest.fn().mockResolvedValue(300),
      topProduct: jest.fn().mockResolvedValue({ productId: "p1", quantitySold: 7 }),
    };

    const result = await service.findMetrics("user-1");

    expect(result).toEqual({
      totalCustomers: 3,
      totalTransactions: 10,
      totalSale: 500,
      totalPurchase: 200,
      profit: 300,
      topProduct: { productId: "p1", quantitySold: 7 },
    });
    for (const fn of Object.values(service.metricsRepository)) {
      expect(fn).toHaveBeenCalledWith("user-1");
    }
  });
});

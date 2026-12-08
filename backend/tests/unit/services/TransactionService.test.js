import { jest } from "@jest/globals";
import { TransactionService } from "../../../src/service/TransactionService.js";
import { BusinessRuleError, EntityNotFound } from "../../../src/exceptions/Exceptions.js";
import { prisma } from "../../../src/database/prisma.js";
import { publish } from "../../../src/messaging/rabbitmq.js";

jest.mock("../../../src/messaging/rabbitmq.js", () => ({ publish: jest.fn() }));

const USER_ID = "user-1";
const CUSTOMER_ID = "customer-1";
const items = [
  { productId: "p1", quantity: 2, unitPrice: 10 },
  { productId: "p2", quantity: 1, unitPrice: 5.5 },
];

describe("TransactionService", () => {
  let service;

  beforeEach(() => {
    service = new TransactionService();
    service.customerService = { findCustomerById: jest.fn().mockResolvedValue({ id: CUSTOMER_ID }) };
    prisma.transaction.create.mockImplementation(async ({ data }) => ({ id: "t1", ...data }));
    prisma.productMovement.createMany.mockResolvedValue({ count: items.length });
  });

  describe("findTransactions / findTransactionById", () => {
    it("lista as transações do usuário", async () => {
      prisma.transaction.findMany.mockResolvedValue([{ id: "t1" }]);
      await expect(service.findTransactions(USER_ID)).resolves.toEqual([{ id: "t1" }]);
      expect(prisma.transaction.findMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    });

    it("retorna a transação com movimentações", async () => {
      prisma.transaction.findFirst.mockResolvedValue({ id: "t1", movements: [] });
      await expect(service.findTransactionById("t1", USER_ID)).resolves.toEqual({ id: "t1", movements: [] });
      expect(prisma.transaction.findFirst).toHaveBeenCalledWith({
        where: { id: "t1", userId: USER_ID },
        include: { movements: true },
      });
    });

    it("lança EntityNotFound quando a transação não existe", async () => {
      prisma.transaction.findFirst.mockResolvedValue(null);
      await expect(service.findTransactionById("t1", USER_ID)).rejects.toBeInstanceOf(EntityNotFound);
    });
  });

  describe("checkTypeTransaction", () => {
    it("exige cliente para VENDA", () => {
      expect(() => service.checkTypeTransaction("VENDA", undefined)).toThrow(BusinessRuleError);
    });

    it("proíbe cliente em COMPRA", () => {
      expect(() => service.checkTypeTransaction("COMPRA", CUSTOMER_ID)).toThrow(BusinessRuleError);
    });

    it("aceita combinações válidas", () => {
      expect(() => service.checkTypeTransaction("VENDA", CUSTOMER_ID)).not.toThrow();
      expect(() => service.checkTypeTransaction("COMPRA", undefined)).not.toThrow();
    });
  });

  describe("createTransaction", () => {
    it("rejeita venda sem cliente sem abrir transação no banco", async () => {
      await expect(
        service.createTransaction({ userId: USER_ID, type: "VENDA", items })
      ).rejects.toThrow("Para venda é necessário o cliente.");
      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(publish).not.toHaveBeenCalled();
    });

    it("rejeita compra com cliente", async () => {
      await expect(
        service.createTransaction({ userId: USER_ID, customerId: CUSTOMER_ID, type: "COMPRA", items })
      ).rejects.toBeInstanceOf(BusinessRuleError);
    });

    it.each([[undefined], [[]]])("rejeita transação sem itens (%p)", async (emptyItems) => {
      await expect(
        service.createTransaction({ userId: USER_ID, type: "COMPRA", items: emptyItems })
      ).rejects.toThrow("É necessário informar pelo menos um item.");
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it("cria uma VENDA com movimentações de SAIDA e publica o evento", async () => {
      const result = await service.createTransaction({
        userId: USER_ID,
        customerId: CUSTOMER_ID,
        type: "VENDA",
        items,
      });

      expect(service.customerService.findCustomerById).toHaveBeenCalledWith(CUSTOMER_ID, USER_ID);
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);

      expect(prisma.transaction.create).toHaveBeenCalledWith({
        data: {
          type: "VENDA",
          userId: USER_ID,
          customerId: CUSTOMER_ID,
          status: "CONCLUIDA",
          totalAmount: 25.5,
        },
      });

      expect(prisma.productMovement.createMany).toHaveBeenCalledWith({
        data: [
          { productId: "p1", quantity: 2, unitPrice: 10, type: "SAIDA", userId: USER_ID, transactionId: "t1" },
          { productId: "p2", quantity: 1, unitPrice: 5.5, type: "SAIDA", userId: USER_ID, transactionId: "t1" },
        ],
      });

      expect(result).toEqual(expect.objectContaining({ id: "t1", totalAmount: 25.5 }));
      expect(publish).toHaveBeenCalledWith("transaction.created", {
        id: "t1",
        userId: USER_ID,
        customerId: CUSTOMER_ID,
        type: "VENDA",
        totalAmount: 25.5,
        items,
      });
    });

    it("cria uma COMPRA com movimentações de ENTRADA sem consultar cliente", async () => {
      await service.createTransaction({ userId: USER_ID, type: "COMPRA", items });

      expect(service.customerService.findCustomerById).not.toHaveBeenCalled();
      const { data } = prisma.productMovement.createMany.mock.calls[0][0];
      expect(data.every((m) => m.type === "ENTRADA")).toBe(true);
      expect(publish).toHaveBeenCalledTimes(1);
    });

    it("não cria nada nem publica quando o cliente da venda não existe", async () => {
      service.customerService.findCustomerById.mockRejectedValue(new EntityNotFound("cliente"));

      await expect(
        service.createTransaction({ userId: USER_ID, customerId: CUSTOMER_ID, type: "VENDA", items })
      ).rejects.toBeInstanceOf(EntityNotFound);

      expect(prisma.transaction.create).not.toHaveBeenCalled();
      expect(prisma.productMovement.createMany).not.toHaveBeenCalled();
      expect(publish).not.toHaveBeenCalled();
    });

    it("não publica o evento quando a transação do banco falha", async () => {
      prisma.productMovement.createMany.mockRejectedValue(new Error("db down"));

      await expect(
        service.createTransaction({ userId: USER_ID, type: "COMPRA", items })
      ).rejects.toThrow("db down");
      expect(publish).not.toHaveBeenCalled();
    });
  });
});

import { createTransactionSchema } from "../../../src/validations/TransactionsSchema.js";

const PRODUCT_ID = "22222222-2222-4222-8222-222222222222";
const CUSTOMER_ID = "33333333-3333-4333-8333-333333333333";

const validItem = { productId: PRODUCT_ID, quantity: 2, unitPrice: 10.5 };

describe("createTransactionSchema", () => {
  it("aceita uma venda válida com cliente", () => {
    const data = { type: "VENDA", customerId: CUSTOMER_ID, items: [validItem] };
    expect(createTransactionSchema.safeParse(data).success).toBe(true);
  });

  it("aceita uma compra sem cliente", () => {
    const data = { type: "COMPRA", items: [validItem] };
    expect(createTransactionSchema.safeParse(data).success).toBe(true);
  });

  it("aceita unitPrice igual a zero", () => {
    const data = { type: "COMPRA", items: [{ ...validItem, unitPrice: 0 }] };
    expect(createTransactionSchema.safeParse(data).success).toBe(true);
  });

  it.each([
    ["tipo inválido", { type: "TROCA", items: [validItem] }],
    ["sem itens", { type: "COMPRA", items: [] }],
    ["items ausente", { type: "COMPRA" }],
    ["customerId que não é uuid", { type: "VENDA", customerId: "abc", items: [validItem] }],
    ["productId que não é uuid", { type: "COMPRA", items: [{ ...validItem, productId: "1" }] }],
    ["quantidade zero", { type: "COMPRA", items: [{ ...validItem, quantity: 0 }] }],
    ["quantidade negativa", { type: "COMPRA", items: [{ ...validItem, quantity: -1 }] }],
    ["preço negativo", { type: "COMPRA", items: [{ ...validItem, unitPrice: -1 }] }],
    ["quantidade como string", { type: "COMPRA", items: [{ ...validItem, quantity: "2" }] }],
  ])("rejeita %s", (_, data) => {
    expect(createTransactionSchema.safeParse(data).success).toBe(false);
  });
});

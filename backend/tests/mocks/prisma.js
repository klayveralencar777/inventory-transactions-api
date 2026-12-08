import { jest } from "@jest/globals";

const MODELS = ["user", "product", "customer", "transaction", "productMovement"];
const METHODS = [
  "findMany", "findFirst", "findUnique", "create", "createMany",
  "update", "delete", "count", "aggregate", "groupBy",
];

function createModel() {
  return Object.fromEntries(METHODS.map((m) => [m, jest.fn()]));
}

export const prisma = {};

/** Recria todos os jest.fn() e reaplica os comportamentos padrão. */
export function resetPrismaMock() {
  for (const model of MODELS) prisma[model] = createModel();
  // $transaction executa o callback usando o próprio mock como "tx".
  prisma.$transaction = jest.fn(async (cb) => cb(prisma));
}

resetPrismaMock();

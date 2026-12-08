import { jest } from "@jest/globals";

/** Cria um objeto `res` do Express com métodos encadeáveis mockados. */
export function mockResponse() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

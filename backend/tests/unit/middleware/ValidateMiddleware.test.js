import { jest } from "@jest/globals";
import { z } from "zod";
import { validate } from "../../../src/middleware/ValidateMiddleware.js";
import { mockResponse } from "../../helpers/http.js";

describe("validate middleware", () => {
  const schema = z.object({ name: z.string(), age: z.number().default(18) });

  it("substitui req.body pelo valor parseado e chama next", () => {
    const req = { body: { name: "Ana", extra: "removido" } };
    const res = mockResponse();
    const next = jest.fn();

    validate(schema)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.body).toEqual({ name: "Ana", age: 18 });
  });

  it("retorna 400 com a lista de issues quando o body é inválido", () => {
    const req = { body: { name: 123 } };
    const res = mockResponse();
    const next = jest.fn();

    validate(schema)(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    const payload = res.json.mock.calls[0][0];
    expect(Array.isArray(payload.error)).toBe(true);
    expect(payload.error[0]).toEqual(expect.objectContaining({ path: ["name"] }));
  });
});

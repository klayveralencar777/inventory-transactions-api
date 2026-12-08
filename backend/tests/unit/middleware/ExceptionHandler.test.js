import { jest } from "@jest/globals";
import exceptionHandler from "../../../src/middleware/ExceptionHandler.js";
import { EntityNotFound } from "../../../src/exceptions/Exceptions.js";
import { mockResponse } from "../../helpers/http.js";

describe("exceptionHandler", () => {
  it("usa o status e a mensagem da exceção de domínio", () => {
    const res = mockResponse();
    exceptionHandler(new EntityNotFound("não achei"), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "não achei", name: "EntityNotFound" });
  });

  it("retorna 500 para erros sem status", () => {
    const res = mockResponse();
    exceptionHandler(new Error("boom"), {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "boom", name: "Error" });
  });
});

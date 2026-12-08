import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../../../src/middleware/AuthMiddleware.js";
import { mockResponse } from "../../helpers/http.js";

describe("authMiddleware", () => {
  let res;
  let next;

  beforeEach(() => {
    res = mockResponse();
    next = jest.fn();
  });

  it("retorna 401 quando o header Authorization não é enviado", () => {
    authMiddleware({ headers: {} }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: "Token não fornecido" });
    expect(next).not.toHaveBeenCalled();
  });

  it("retorna 401 quando o token é inválido", () => {
    authMiddleware({ headers: { authorization: "Bearer token-invalido" } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: "Token inválido" });
    expect(next).not.toHaveBeenCalled();
  });

  it("retorna 401 quando o token foi assinado com outro segredo", () => {
    const token = jwt.sign({ id: "u1" }, "outro-segredo");
    authMiddleware({ headers: { authorization: `Bearer ${token}` } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("retorna 401 quando o token está expirado", () => {
    const token = jwt.sign({ id: "u1" }, process.env.JWT_SECRET, { expiresIn: -10 });
    authMiddleware({ headers: { authorization: `Bearer ${token}` } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("popula req.user e chama next quando o token é válido", () => {
    const token = jwt.sign({ id: "u1" }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual(expect.objectContaining({ id: "u1" }));
    expect(res.status).not.toHaveBeenCalled();
  });
});

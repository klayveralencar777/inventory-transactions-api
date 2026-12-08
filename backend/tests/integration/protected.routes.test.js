import request from "supertest";
import app from "../../src/app.js";

describe("rotas protegidas por JWT", () => {
  it.each([
    ["get", "/products"],
    ["post", "/products"],
    ["get", "/customers"],
    ["post", "/customers"],
    ["get", "/transactions"],
    ["post", "/transactions"],
    ["get", "/movements"],
    ["get", "/metrics"],
    ["get", "/metrics/analyze"],
  ])("%s %s retorna 401 sem token", async (method, path) => {
    const res = await request(app)[method](path);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token não fornecido" });
  });

  it("retorna 401 com token inválido", async () => {
    const res = await request(app).get("/products").set("Authorization", "Bearer invalido");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token inválido" });
  });
});

import { jest } from "@jest/globals";
import { GroqService } from "../../../src/service/GroqService.js";

const METRICS = { totalCustomers: 1, profit: 100 };

function fetchResponse({ ok = true, status = 200, body = {} } = {}) {
  return { ok, status, json: jest.fn().mockResolvedValue(body) };
}

describe("GroqService", () => {
  let service;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.GROQ_API_KEY = "groq-test-key";
    global.fetch = jest.fn();
    service = new GroqService();
    service.metricsService = { findMetrics: jest.fn().mockResolvedValue(METRICS) };
  });

  afterEach(() => {
    delete process.env.GROQ_API_KEY;
    global.fetch = originalFetch;
  });

  it("lança erro 503 quando GROQ_API_KEY não está configurada", async () => {
    delete process.env.GROQ_API_KEY;

    await expect(service.analyzeMetrics("user-1")).rejects.toMatchObject({ statusCode: 503 });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("envia as métricas para a Groq e retorna a análise", async () => {
    global.fetch.mockResolvedValue(
      fetchResponse({ body: { choices: [{ message: { content: "Análise ok" } }] } })
    );

    await expect(service.analyzeMetrics("user-1")).resolves.toBe("Análise ok");

    expect(service.metricsService.findMetrics).toHaveBeenCalledWith("user-1");
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer groq-test-key");

    const body = JSON.parse(options.body);
    expect(body.model).toEqual(expect.any(String));
    expect(body.messages[0].role).toBe("user");
    expect(body.messages[0].content).toContain(JSON.stringify(METRICS, null, 2));
  });

  it("lança erro 502 quando a API responde com status de erro", async () => {
    global.fetch.mockResolvedValue(fetchResponse({ ok: false, status: 429 }));

    await expect(service.analyzeMetrics("user-1")).rejects.toMatchObject({
      statusCode: 502,
      message: "A Groq API retornou o status 429.",
    });
  });

  it.each([
    [{}],
    [{ choices: [] }],
    [{ choices: [{ message: { content: "   " } }] }],
    [{ choices: [{ message: { content: 42 } }] }],
  ])("lança erro 502 quando a resposta não tem análise válida (%o)", async (body) => {
    global.fetch.mockResolvedValue(fetchResponse({ body }));

    await expect(service.analyzeMetrics("user-1")).rejects.toMatchObject({ statusCode: 502 });
  });
});

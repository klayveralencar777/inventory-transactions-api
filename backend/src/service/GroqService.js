import { MetricsService } from "./MetricsService.js";

export class GroqService {
    constructor() {
        this.metricsService = new MetricsService();
        this.apiUrl = "https://api.groq.com/openai/v1/chat/completions";
    }

    async analyzeMetrics(userId) {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            const error = new Error("A variável de ambiente GROQ_API_KEY não está configurada.");
            error.statusCode = 503;
            throw error;
        }

        const metrics = await this.metricsService.findMetrics(userId);
        const prompt = `Analise os resultados das métricas a seguir com o objetivo de aumentar o lucro e a escalabilidade do negócio.
Analise cada métrica e apresente pelo menos uma proposta prática de melhoria para cada uma.
Organize a resposta em tópicos verticais, incluindo clientes, transações, vendas, compras, lucro e produto mais vendido.
Métricas: ${JSON.stringify(metrics, null, 2)}`;

        const response = await fetch(this.apiUrl, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant",
                messages: [{ role: "user", content: prompt }],
            }),
        });

        if (!response.ok) {
            const error = new Error(`A Groq API retornou o status ${response.status}.`);
            error.statusCode = 502;
            throw error;
        }

        const data = await response.json();
        const analysis = data?.choices?.[0]?.message?.content;
        if (typeof analysis !== "string" || !analysis.trim()) {
            const error = new Error("A Groq API não retornou uma análise válida.");
            error.statusCode = 502;
            throw error;
        }

        return analysis;
    }
}

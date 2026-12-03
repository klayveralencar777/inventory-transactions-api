import { GroqService } from "../service/GroqService.js";

export class GroqController {
    constructor() {
        this.groqService = new GroqService();
    }

    async analyzeMetrics(req, res) {
        try {
            const analysis = await this.groqService.analyzeMetrics(req.user.id);
            return res.status(200).json({ analysis });
        } catch (error) {
            return res.status(error.statusCode || 500).json({ error: error.message });
        }
    }
}

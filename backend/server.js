import "dotenv/config";
import app from './src/app.js'
import { connectRabbit } from "./src/messaging/rabbitmq.js";
import { startConsumers } from "./src/messaging/consumers.js";

const port = 3333

async function bootstrap() {
    await connectRabbit();
    await startConsumers();

    app.listen(port, () => {
        console.log(`Server running`)
    })
}

bootstrap().catch((err) => {
    console.error(err);
    process.exit(1);
});

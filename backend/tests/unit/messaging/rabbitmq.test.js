import { jest } from "@jest/globals";

jest.mock("amqplib", () => ({ __esModule: true, default: { connect: jest.fn() } }));

function createChannel() {
  return {
    assertExchange: jest.fn().mockResolvedValue(undefined),
    assertQueue: jest.fn().mockResolvedValue(undefined),
    bindQueue: jest.fn().mockResolvedValue(undefined),
    prefetch: jest.fn().mockResolvedValue(undefined),
    publish: jest.fn().mockReturnValue(true),
    consume: jest.fn(),
    ack: jest.fn(),
    nack: jest.fn(),
  };
}

function createConnection(channel) {
  const handlers = {};
  return {
    handlers,
    on: jest.fn((event, cb) => { handlers[event] = cb; }),
    createChannel: jest.fn().mockResolvedValue(channel),
  };
}

describe("rabbitmq", () => {
  let rabbit;
  let amqp;
  let channel;
  let connection;

  beforeEach(async () => {
    // O módulo guarda o canal em uma variável de módulo: isola cada teste.
    jest.resetModules();
    amqp = (await import("amqplib")).default;
    rabbit = await import("../../../src/messaging/rabbitmq.js");

    channel = createChannel();
    connection = createConnection(channel);
    amqp.connect.mockResolvedValue(connection);

    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("publish", () => {
    it("retorna false quando não há canal conectado", () => {
      expect(rabbit.publish("x", {})).toBe(false);
    });

    it("publica o payload como JSON persistente na exchange", async () => {
      await rabbit.connectRabbit();

      expect(rabbit.publish("transaction.created", { id: "t1" })).toBe(true);

      const [exchange, routingKey, buffer, options] = channel.publish.mock.calls[0];
      expect(exchange).toBe("app.events");
      expect(routingKey).toBe("transaction.created");
      expect(JSON.parse(buffer.toString())).toEqual({ id: "t1" });
      expect(options).toEqual({ persistent: true, contentType: "application/json" });
    });

    it("volta a retornar false depois que a conexão é fechada", async () => {
      await rabbit.connectRabbit();
      connection.handlers.close();

      expect(rabbit.publish("x", {})).toBe(false);
    });
  });

  describe("connectRabbit", () => {
    it("conecta e declara a exchange topic durável", async () => {
      await rabbit.connectRabbit();

      expect(amqp.connect).toHaveBeenCalledTimes(1);
      expect(channel.assertExchange).toHaveBeenCalledWith("app.events", "topic", { durable: true });
    });

    it("tenta novamente e lança erro após esgotar as tentativas", async () => {
      jest.useFakeTimers();
      amqp.connect.mockRejectedValue(new Error("ECONNREFUSED"));

      const promise = rabbit.connectRabbit(2);
      const assertion = expect(promise).rejects.toThrow("Não foi possível conectar ao RabbitMQ");
      await jest.runAllTimersAsync();
      await assertion;

      expect(amqp.connect).toHaveBeenCalledTimes(2);
    });

    it("conecta em uma tentativa posterior", async () => {
      jest.useFakeTimers();
      amqp.connect.mockRejectedValueOnce(new Error("ECONNREFUSED")).mockResolvedValueOnce(connection);

      const promise = rabbit.connectRabbit(3);
      await jest.runAllTimersAsync();
      await expect(promise).resolves.toBeUndefined();

      expect(amqp.connect).toHaveBeenCalledTimes(2);
    });
  });

  describe("subscribe", () => {
    async function subscribeAndGetConsumer(handler) {
      await rabbit.connectRabbit();
      await rabbit.subscribe("fila", "transaction.created", handler);
      return channel.consume.mock.calls[0][1];
    }

    const message = (payload) => ({ content: Buffer.from(JSON.stringify(payload)) });

    it("declara a fila, faz o bind e define prefetch", async () => {
      await subscribeAndGetConsumer(jest.fn());

      expect(channel.assertQueue).toHaveBeenCalledWith("fila", { durable: true });
      expect(channel.bindQueue).toHaveBeenCalledWith("fila", "app.events", "transaction.created");
      expect(channel.prefetch).toHaveBeenCalledWith(10);
    });

    it("faz ack quando o handler processa a mensagem", async () => {
      const handler = jest.fn().mockResolvedValue(undefined);
      const consumer = await subscribeAndGetConsumer(handler);
      const msg = message({ id: "t1" });

      await consumer(msg);

      expect(handler).toHaveBeenCalledWith({ id: "t1" });
      expect(channel.ack).toHaveBeenCalledWith(msg);
      expect(channel.nack).not.toHaveBeenCalled();
    });

    it("faz nack sem requeue quando o handler falha", async () => {
      const consumer = await subscribeAndGetConsumer(jest.fn().mockRejectedValue(new Error("falhou")));
      const msg = message({ id: "t1" });

      await consumer(msg);

      expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
      expect(channel.ack).not.toHaveBeenCalled();
    });

    it("faz nack quando a mensagem não é um JSON válido", async () => {
      const handler = jest.fn();
      const consumer = await subscribeAndGetConsumer(handler);
      const msg = { content: Buffer.from("não é json") };

      await consumer(msg);

      expect(handler).not.toHaveBeenCalled();
      expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
    });

    it("ignora mensagens nulas (consumer cancelado)", async () => {
      const handler = jest.fn();
      const consumer = await subscribeAndGetConsumer(handler);

      await consumer(null);

      expect(handler).not.toHaveBeenCalled();
      expect(channel.ack).not.toHaveBeenCalled();
    });
  });
});

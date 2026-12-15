const http = require("http");
const RequestManager = require("../../src/core/requestManager");
const { logger } = require("../../src/core/logger");
const {
  ApiTimeoutError,
  NetworkError,
  InvalidResponseBodyError,
  SchemaValidationError,
} = require("../../src/core/errors");
const { expectResponseSchema } = require("../contrato/schemaValidator");

describe("RequestManager: falhas e contexto", () => {
  let server;
  let baseUrl;
  let manager;
  let requestCount;
  let receivedCorrelationId;

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      requestCount += 1;
      receivedCorrelationId = req.headers["x-correlation-id"];

      if (req.url === "/timeout") return;
      if (req.url === "/bad-request") {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "requisição inválida" }));
        return;
      }
      if (req.url === "/malformed") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"body":');
        return;
      }
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "erro simulado" }));
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(() => {
    RequestManager.resetInstance();
    manager = RequestManager.getInstance();
    manager.baseUrl = baseUrl;
    manager.timeoutMs = 30;
    manager.retryAttempts = 1;
    manager.retryBackoffMs = 1;
    requestCount = 0;
    receivedCorrelationId = undefined;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    RequestManager.resetInstance();
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  it("classifica HTTP 5xx e repete GET com backoff", async () => {
    const logSpy = jest.spyOn(logger, "log").mockImplementation(() => {});
    await expect(manager.get("/error")).rejects.toMatchObject({
      name: "UnexpectedStatusError",
      status: 500,
    });
    expect(requestCount).toBe(2);
    expect(receivedCorrelationId).toEqual(expect.any(String));
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining(`correlationId=${receivedCorrelationId} GET /error status=500`),
      })
    );
  });

  it("classifica HTTP 4xx inesperado sem repetir a requisição", async () => {
    await expect(manager.get("/bad-request")).rejects.toMatchObject({
      name: "UnexpectedStatusError",
      status: 400,
    });
    expect(requestCount).toBe(1);
  });

  it("converte timeout em ApiTimeoutError", async () => {
    await expect(manager.get("/timeout")).rejects.toBeInstanceOf(ApiTimeoutError);
    expect(requestCount).toBe(2);
  });

  it("converte falha de conexão em NetworkError", async () => {
    manager.baseUrl = "http://127.0.0.1:1";
    await expect(manager.get("/offline")).rejects.toBeInstanceOf(NetworkError);
  });

  it("converte JSON inválido em InvalidResponseBodyError", async () => {
    await expect(manager.get("/malformed")).rejects.toBeInstanceOf(InvalidResponseBodyError);
  });

  it("usa SchemaValidationError para violações de contrato", () => {
    expect(() =>
      expectResponseSchema({ body: { value: 42 } }, {
        type: "object",
        required: ["value"],
        properties: { value: { type: "string" } },
      }, "Resposta simulada")
    ).toThrow(SchemaValidationError);
  });
});

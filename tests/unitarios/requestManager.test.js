const RequestManager = require("../../src/core/requestManager");
const { BASE_URL, TIMEOUT, SLOW_REQUEST_THRESHOLD_MS } = require("../../src/config/api");
const { logger } = require("../../src/core/logger");

//Testes Unitários do RequestManager (Núcleo HTTP e Singleton)
describe("Testes Unitários do RequestManager", () => {
  beforeEach(() => {
    RequestManager.resetInstance();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    RequestManager.resetInstance();
  });

  it("Deve garantir que duas chamadas a getInstance() devolvem exatamente a mesma instância (Singleton)", () => {
    const instancia1 = RequestManager.getInstance();
    const instancia2 = RequestManager.getInstance();

    expect(instancia1).toBe(instancia2);
    expect(instancia1).toBeInstanceOf(RequestManager);
  });

  it("Deve lançar erro ao tentar instanciar diretamente via operador new quando já existe instância", () => {
    RequestManager.getInstance();

    expect(() => new RequestManager()).toThrow(
      "Instância já existente. Utilize RequestManager.getInstance() para obter a instância única."
    );
  });

  it("Deve permitir criar nova instância após chamar resetInstance()", () => {
    const primeiraInstancia = RequestManager.getInstance();
    RequestManager.resetInstance();
    const segundaInstancia = RequestManager.getInstance();

    expect(segundaInstancia).not.toBe(primeiraInstancia);
  });

  it("Deve inicializar com BASE_URL, timeout e cabeçalhos JSON padrão configurados", () => {
    const manager = RequestManager.getInstance();

    expect(manager.baseUrl).toBe(BASE_URL);
    expect(manager.timeoutMs).toBe(TIMEOUT);
    expect(manager.slowRequestThresholdMs).toBe(SLOW_REQUEST_THRESHOLD_MS);
    expect(manager.defaultHeaders).toEqual({
      "Content-Type": "application/json",
      Accept: "application/json",
    });
  });

  it("Deve armazenar, recuperar e limpar o token de autenticação na instância única", () => {
    const manager = RequestManager.getInstance();
    expect(manager.getAuthToken()).toBeNull();

    manager.setAuthToken("Bearer token_teste_123");
    expect(manager.getAuthToken()).toBe("Bearer token_teste_123");

    manager.clearAuthToken();
    expect(manager.getAuthToken()).toBeNull();
  });

  it("Deve configurar os métodos GET, POST, PUT e DELETE com cabeçalhos padrão e Authorization", () => {
    const manager = RequestManager.getInstance();
    manager.setAuthToken("Bearer abc123xyz");

    const reqGet = manager.get("/usuarios");
    const reqPost = manager.post("/login");
    const reqPut = manager.put("/produtos/123");
    const reqDelete = manager.delete("/carrinhos/cancelar-compra");

    expect(reqGet.url).toBe(`${BASE_URL}/usuarios`);
    expect(reqPost.url).toBe(`${BASE_URL}/login`);
    expect(reqPut.url).toBe(`${BASE_URL}/produtos/123`);
    expect(reqDelete.url).toBe(`${BASE_URL}/carrinhos/cancelar-compra`);

    expect(reqGet.header["Content-Type"]).toBe("application/json");
    expect(reqGet.header.Accept).toBe("application/json");
    expect(reqGet.header.Authorization).toBe("Bearer abc123xyz");
  });

  it("Não deve enviar cabeçalho Authorization quando o token não estiver definido", () => {
    const manager = RequestManager.getInstance();
    const req = manager.get("/produtos");

    expect(req.header.Authorization).toBeUndefined();
  });

  it("Deve registrar alerta específico no logger quando receber status 429 com Retry-After", () => {
    const logSpy = jest.spyOn(logger, "log").mockImplementation(() => {});
    const manager = RequestManager.getInstance();
    const req = manager.get("/usuarios");

    req.emit("response", { status: 429, headers: { "retry-after": "5" } });

    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        level: "warn",
        module: "usuarios",
        message: expect.stringContaining("Rate limit atingido (HTTP 429)"),
      })
    );
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("Retry-After: 5"),
      })
    );
  });

  it("Deve registrar alerta no logger quando a requisição ultrapassar o limite de lentidão", () => {
    const logSpy = jest.spyOn(logger, "log").mockImplementation(() => {});
    const dateSpy = jest.spyOn(Date, "now").mockReturnValueOnce(1000).mockReturnValueOnce(3500);

    const manager = RequestManager.getInstance();
    const req = manager.get("/produtos");

    req.emit("response", { status: 200, headers: {} });

    expect(dateSpy).toHaveBeenCalledTimes(2);
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        level: "warn",
        module: "produtos",
        message: expect.stringContaining("Requisição lenta detectada em GET /produtos: 2500ms"),
      })
    );
  });
});

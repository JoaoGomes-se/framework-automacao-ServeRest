const RequestManager = require("../../src/core/requestManager");
const { BASE_URL, TIMEOUT } = require("../../src/config/api");

//Testes Unitários do RequestManager (Núcleo HTTP e Singleton)
describe("Testes Unitários do RequestManager", () => {
  beforeEach(() => {
    RequestManager.resetInstance();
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
});

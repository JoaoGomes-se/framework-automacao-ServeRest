const AuthService = require("../../src/services/authService");
const UserService = require("../../src/services/userService");
const ProductService = require("../../src/services/productService");
const CartService = require("../../src/services/cartService");
const { CREDENTIALS } = require("../../src/config/api");
const { generateUniqueEmail, generateUniqueProductName } = require("../../src/helpers/utils");
const schemas = require("./schemas");
const { expectResponseSchema, validateSchema } = require("./schemaValidator");

jest.setTimeout(30000);

describe("Contratos da API ServeRest", () => {
  const authService = new AuthService();
  const cartService = new CartService();
  let adminId;
  let adminToken;
  let buyerId;
  let buyerToken;
  let productId;
  let userId;
  let adminEmail;
  const createdUserIds = [];

  beforeAll(async () => {
    adminEmail = generateUniqueEmail();
    const adminResponse = await UserService.cadastrar({
      nome: "Admin Contrato QA",
      email: adminEmail,
      password: CREDENTIALS.password,
      administrador: "true",
    }).expect(201);
    expectResponseSchema(adminResponse, schemas.userCreated, "Cadastro do administrador");
    adminId = adminResponse.body._id;
    createdUserIds.push(adminId);

    const loginResponse = await authService
      .login({ email: adminEmail, password: CREDENTIALS.password })
      .expect(200);
    expectResponseSchema(loginResponse, schemas.loginSuccess, "Login do administrador");
    adminToken = loginResponse.body.authorization;

    const buyerEmail = generateUniqueEmail();
    const buyerResponse = await UserService.cadastrar({
      nome: "Comprador Contrato QA",
      email: buyerEmail,
      password: CREDENTIALS.password,
      administrador: "false",
    }).expect(201);
    expectResponseSchema(buyerResponse, schemas.userCreated, "Cadastro do comprador");
    buyerId = buyerResponse.body._id;
    createdUserIds.push(buyerId);

    const buyerLogin = await authService
      .login({ email: buyerEmail, password: CREDENTIALS.password })
      .expect(200);
    expectResponseSchema(buyerLogin, schemas.loginSuccess, "Login do comprador");
    buyerToken = buyerLogin.body.authorization;

    const productResponse = await ProductService.cadastrar(
      {
        nome: generateUniqueProductName(),
        preco: 120,
        descricao: "Produto para contrato",
        quantidade: 10,
      },
      adminToken
    ).expect(201);
    expectResponseSchema(productResponse, schemas.productCreated, "Cadastro do produto");
    productId = productResponse.body._id;
  });

  afterAll(async () => {
    if (buyerToken) await cartService.cancelarCompra(buyerToken);
    if (productId && adminToken) await ProductService.excluir(productId, adminToken);
    for (const createdId of createdUserIds) await UserService.excluir(createdId);
  });

  describe("Login", () => {
    it("valida o esquema da resposta de sucesso", async () => {
      const response = await authService
        .login({ email: adminEmail, password: CREDENTIALS.password })
        .expect(200);
      expectResponseSchema(response, schemas.loginSuccess, "Login válido");
    });

    it("valida o esquema da resposta para credenciais inválidas", async () => {
      const response = await authService
        .login({ email: adminEmail, password: "senha_incorreta_contrato" })
        .expect(401);
      expectResponseSchema(response, schemas.loginError, "Login inválido");
    });
  });

  describe("Usuários", () => {
    it("valida o esquema da listagem de usuários", async () => {
      const response = await UserService.listar().expect(200);
      expectResponseSchema(response, schemas.userList, "Lista de usuários");
    });

    it("valida o esquema de cadastro e de consulta por ID", async () => {
      const response = await UserService.cadastrar({
        nome: "Usuário Contrato QA",
        email: generateUniqueEmail(),
        password: "senhaContrato123",
        administrador: "false",
      }).expect(201);
      expectResponseSchema(response, schemas.userCreated, "Cadastro de usuário");
      userId = response.body._id;
      createdUserIds.push(userId);

      const lookup = await UserService.buscarPorId(userId).expect(200);
      expectResponseSchema(lookup, schemas.userDetails, "Consulta de usuário");
      expect(lookup.body).toMatchObject({ nome: "Usuário Contrato QA", _id: userId });
    });

    it("valida o esquema de erro para e-mail duplicado", async () => {
      const email = generateUniqueEmail();
      const first = await UserService.cadastrar({
        nome: "Usuário Duplicado QA",
        email,
        password: "senhaContrato123",
        administrador: "false",
      }).expect(201);
      expectResponseSchema(first, schemas.userCreated, "Cadastro para duplicidade");
      createdUserIds.push(first.body._id);

      const response = await UserService.cadastrar({
        nome: "Usuário Duplicado QA",
        email,
        password: "senhaContrato123",
        administrador: "false",
      }).expect(400);
      expectResponseSchema(response, schemas.duplicateUser, "E-mail duplicado");
    });
  });

  describe("Produtos", () => {
    it("valida o esquema de consulta do produto", async () => {
      const response = await ProductService.buscarPorId(productId).expect(200);
      expectResponseSchema(response, schemas.productDetails, "Consulta de produto");
    });

    it("valida o esquema de listagem de produtos", async () => {
      const response = await ProductService.listar().expect(200);
      expectResponseSchema(response, schemas.productList, "Lista de produtos");
    });

    it("valida o esquema de erro para preço inválido", async () => {
      const response = await ProductService.cadastrar(
        {
          nome: generateUniqueProductName(),
          preco: -1,
          descricao: "Produto inválido para contrato",
          quantidade: 1,
        },
        adminToken
      ).expect(400);
      expectResponseSchema(response, schemas.invalidProduct, "Preço inválido");
    });

    it("valida a resposta de autenticação ausente", async () => {
      const response = await ProductService.cadastrar({
        nome: generateUniqueProductName(),
        preco: 10,
        descricao: "Produto sem token",
        quantidade: 1,
      }).expect(401);
      expectResponseSchema(response, schemas.authenticationError, "Produto sem token");
    });
  });

  describe("Carrinhos", () => {
    it("valida o esquema de criação com produto disponível", async () => {
      const response = await cartService
        .cadastrar(
          { produtos: [{ idProduto: productId, quantidade: 1 }] },
          buyerToken
        )
        .expect(201);
      expectResponseSchema(response, schemas.cartCreated, "Criação de carrinho");
    });

    it("valida o esquema de cancelamento da compra", async () => {
      const response = await cartService.cancelarCompra(buyerToken).expect(200);
      expectResponseSchema(response, schemas.cartCancelled, "Cancelamento da compra");
    });

    it("valida o esquema de erro quando falta autenticação", async () => {
      const response = await cartService
        .cadastrar({ produtos: [{ idProduto: productId, quantidade: 1 }] })
        .expect(401);
      expectResponseSchema(response, schemas.authenticationError, "Carrinho sem token");
    });
  });

  it("detecta uma resposta fora do esquema de login", () => {
    const respostaMalformada = {
      message: "Login realizado com sucesso",
      authorization: 123,
    };

    const result = validateSchema(respostaMalformada, schemas.loginSuccess);
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ message: expect.stringContaining("string") })])
    );
  });
});

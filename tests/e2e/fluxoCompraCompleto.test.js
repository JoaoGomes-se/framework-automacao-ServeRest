const RequestManager = require('../../src/core/requestManager');
const AuthService = require('../../src/services/authService');
const userService = require('../../src/services/userService');
const productService = require('../../src/services/productService');
const CartService = require('../../src/services/cartService');
const TestContext = require('../../src/core/context');
const { CREDENTIALS } = require('../../src/config/api');
const { generateUniqueEmail, generateUniqueProductName } = require('../../src/helpers/utils');
const { logger } = require('../../src/core/logger');

describe('Atividade 1.4 - Fluxo Ponta a Ponta (E2E) Completo na ServeRest', () => {
  const requestManager = RequestManager.getInstance();
  const authService = new AuthService();
  const cartService = new CartService();

  afterAll(async () => {
    const token = TestContext.get('e2eToken');
    const productId = TestContext.get('e2eProductId');
    const userId = TestContext.get('e2eUserId');

    if (token) {
      await cartService.cancelarCompra(token);
      if (productId) {
        const resDelProd = await productService.excluir(productId, token);
        expect(resDelProd.status).toBe(200);
      }
    }
    if (userId) {
      const resDelUser = await userService.excluir(userId);
      expect(resDelUser.status).toBe(200);
    }
    requestManager.clearAuthToken();
    TestContext.clear();
  });

  it('Deve executar o ciclo completo: Usuário -> Edição -> Login -> Produto -> Carrinho -> Conclusão da Compra', async () => {
    logger.info('Iniciando fluxo E2E completo de compra', { module: 'e2e' });

    // 1. POST /usuarios — Cadastrar administrador
    const emailInicial = generateUniqueEmail();
    const resUser = await userService
      .cadastrar({
        nome: 'Cliente E2E QA',
        email: emailInicial,
        password: CREDENTIALS.password,
        administrador: 'true'
      })
      .expect(201);

    const userId = resUser.body._id;
    TestContext.set('e2eUserId', userId);

    // 2. PUT /usuarios/{_id} — Atualizar dados cadastrais do usuário
    const emailAtualizado = generateUniqueEmail();
    const resPutUser = await requestManager
      .put(`/usuarios/${userId}`)
      .send({
        nome: 'Cliente E2E Atualizado',
        email: emailAtualizado,
        password: CREDENTIALS.password,
        administrador: 'true'
      })
      .expect(200);

    expect(resPutUser.body.message).toBe('Registro alterado com sucesso');

    // 3. POST /login — Autenticar com o usuário atualizado
    const resLogin = await authService
      .login({
        email: emailAtualizado,
        password: CREDENTIALS.password
      })
      .expect(200);

    const token = resLogin.body.authorization;
    TestContext.set('e2eToken', token);
    requestManager.setAuthToken(token);

    // 4. POST /produtos — Cadastrar produto no catálogo
    const nomeProduto = generateUniqueProductName();
    const resProd = await productService
      .cadastrar(
        {
          nome: nomeProduto,
          preco: 250,
          descricao: 'Produto criado no fluxo E2E',
          quantidade: 10
        },
        token
      )
      .expect(201);

    const productId = resProd.body._id;
    TestContext.set('e2eProductId', productId);

    // 5. PUT /produtos/{_id} — Atualizar preço e estoque do produto
    const resPutProd = await requestManager
      .put(`/produtos/${productId}`)
      .send({
        nome: `${nomeProduto} Editado`,
        preco: 300,
        descricao: 'Produto atualizado no fluxo E2E',
        quantidade: 8
      })
      .expect(200);

    expect(resPutProd.body.message).toBe('Registro alterado com sucesso');

    // 6. POST /carrinhos — Criar carrinho com 2 unidades do produto (2 * 300 = 600)
    const resCart = await requestManager
      .post('/carrinhos')
      .send({
        produtos: [{ idProduto: productId, quantidade: 2 }]
      })
      .expect(201);

    const cartId = resCart.body._id;

    // 7. GET /carrinhos — Listar carrinhos ativos
    const resListCarts = await cartService.listar().expect(200);
    expect(Array.isArray(resListCarts.body.carrinhos)).toBe(true);

    // 8. GET /carrinhos/{_id} — Buscar carrinho específico e validar integridade
    const resGetCart = await cartService.buscarPorId(cartId).expect(200);
    expect(resGetCart.body._id).toBe(cartId);
    expect(resGetCart.body.precoTotal).toBe(600);
    expect(resGetCart.body.quantidadeTotal).toBe(2);

    // 9. DELETE /carrinhos/concluir-compra — Concluir a compra e remover carrinho
    const resConcluir = await requestManager
      .delete('/carrinhos/concluir-compra')
      .expect(200);

    expect(resConcluir.body.message).toBe('Registro excluído com sucesso');

    // 10. Conferir baixa definitiva no estoque (8 - 2 = 6 unidades)
    const resProdFinal = await productService.buscarPorId(productId).expect(200);
    expect(resProdFinal.body.quantidade).toBe(6);

    logger.info('Fluxo E2E completo concluído com sucesso', { module: 'e2e' });
  });
});
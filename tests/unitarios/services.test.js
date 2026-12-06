const CartService = require("../../src/services/cartService");
const productService = require("../../src/services/productService");
const userService = require("../../src/services/userService");

describe("Testes Unitários da Camada de Serviços (lacunas de cobertura)", () => {
  describe("CartService", () => {
    const cartService = new CartService();

    it("Deve montar requisição GET /carrinhos sem e com query params", () => {
      const reqSemParams = cartService.listar();
      expect(reqSemParams.method).toBe("GET");
      expect(reqSemParams.url).toContain("/carrinhos");
      expect(reqSemParams.qs).toEqual({});

      const reqComParams = cartService.listar({ idUsuario: "user-1" });
      expect(reqComParams.method).toBe("GET");
      expect(reqComParams.qs).toEqual({ idUsuario: "user-1" });
    });

    it("Deve montar requisição GET /carrinhos/:id com buscarPorId()", () => {
      const req = cartService.buscarPorId("cart-123");
      expect(req.method).toBe("GET");
      expect(req.url).toContain("/carrinhos/cart-123");
    });

    it("Deve montar cadastrar() e cancelarCompra() sem token Authorization", () => {
      const reqCadastro = cartService.cadastrar({ produtos: [] });
      expect(reqCadastro.method).toBe("POST");
      expect(reqCadastro.header.Authorization).toBeUndefined();

      const reqCancelar = cartService.cancelarCompra();
      expect(reqCancelar.method).toBe("DELETE");
      expect(reqCancelar.url).toContain("/carrinhos/cancelar-compra");
      expect(reqCancelar.header.Authorization).toBeUndefined();
    });
  });

  describe("ProductService", () => {
    it("Deve aplicar query params ao listar() e omitir Authorization ao excluir() sem token", () => {
      const reqListar = productService.listar({ nome: "Teclado" });
      expect(reqListar.method).toBe("GET");
      expect(reqListar.qs).toEqual({ nome: "Teclado" });

      const reqExcluir = productService.excluir("prod-123");
      expect(reqExcluir.method).toBe("DELETE");
      expect(reqExcluir.url).toContain("/produtos/prod-123");
      expect(reqExcluir.header.Authorization).toBeUndefined();
    });
  });

  describe("UserService", () => {
    it("Deve aplicar query params ao listar() usuários", () => {
      const req = userService.listar({ administrador: "true" });
      expect(req.method).toBe("GET");
      expect(req.qs).toEqual({ administrador: "true" });
    });
  });
});

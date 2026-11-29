const { generateUniqueEmail, generateUniqueProductName } = require("../../src/helpers/utils");

describe("Utilitários de geração de dados", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("generateUniqueEmail", () => {
    it("gera e-mail no formato esperado", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);
      jest.spyOn(Math, "random").mockReturnValue(0.1234);

      expect(generateUniqueEmail()).toBe("qa_kaio_1700000000000_1234@qatest.com");
    });

    it("gera resultados diferentes quando o valor aleatório muda", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);
      const randomSpy = jest.spyOn(Math, "random");
      randomSpy.mockReturnValueOnce(0).mockReturnValueOnce(0.9999);

      expect(generateUniqueEmail()).not.toBe(generateUniqueEmail());
    });
  });

  describe("generateUniqueProductName", () => {
    it("gera nome de produto no formato esperado", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);
      jest.spyOn(Math, "random").mockReturnValue(0.5678);

      expect(generateUniqueProductName()).toBe("Produto Teste QA 1700000000000_5678");
    });

    it("gera resultados diferentes quando o valor aleatório muda", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);
      const randomSpy = jest.spyOn(Math, "random");
      randomSpy.mockReturnValueOnce(0).mockReturnValueOnce(0.9999);

      expect(generateUniqueProductName()).not.toBe(generateUniqueProductName());
    });
  });
});

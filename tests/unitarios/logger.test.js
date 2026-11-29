const fs = require("fs");
const { once } = require("events");
const { logger, logFilePath } = require("../../src/core/logger");

describe("Logger", () => {
  it("formata o módulo e mascara tokens no arquivo de log", async () => {
    const finished = once(logger, "finish");
    logger.info({
      module: "teste-unitario",
      message: "Token Bearer abcdefgh1234567890",
    });
    logger.end();
    await finished;

    const logContent = fs.readFileSync(logFilePath, "utf8");

    expect(logContent).toContain("INFO | teste-unitario | Token Bearer abcdefgh...");
    expect(logContent).not.toContain("abcdefgh1234567890");
  });
});

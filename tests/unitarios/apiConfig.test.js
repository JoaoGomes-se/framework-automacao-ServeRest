const CONFIG_ENV_KEYS = [
  "ENV_FILE",
  "NODE_ENV",
  "BASE_URL",
  "REQUEST_TIMEOUT",
  "SLOW_REQUEST_THRESHOLD_MS",
  "LOG_LEVEL",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
];

function loadApiConfig(envOverrides = {}) {
  const previousEnv = Object.fromEntries(CONFIG_ENV_KEYS.map((key) => [key, process.env[key]]));

  try {
    CONFIG_ENV_KEYS.forEach((key) => delete process.env[key]);
    process.env.ENV_FILE = ".env.unit-test-not-found";
    Object.assign(process.env, envOverrides);

    let apiConfig;
    jest.isolateModules(() => {
      apiConfig = require("../../src/config/api");
    });
    return apiConfig;
  } finally {
    CONFIG_ENV_KEYS.forEach((key) => {
      if (previousEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previousEnv[key];
      }
    });
  }
}

describe("Configuração da API", () => {
  it("usa a URL base definida no ambiente", () => {
    const apiConfig = loadApiConfig({ BASE_URL: "https://api.exemplo.test" });

    expect(apiConfig.BASE_URL).toBe("https://api.exemplo.test");
  });

  it("usa a URL base padrão quando BASE_URL não está definida", () => {
    const apiConfig = loadApiConfig();

    expect(apiConfig.BASE_URL).toBe("https://serverest.dev");
  });

  it("usa o limite padrão de requisição lenta quando não definido no ambiente", () => {
    const apiConfig = loadApiConfig();

    expect(apiConfig.SLOW_REQUEST_THRESHOLD_MS).toBe(2000);
  });

  it("usa o limite de requisição lenta definido no ambiente", () => {
    const apiConfig = loadApiConfig({ SLOW_REQUEST_THRESHOLD_MS: "1500" });

    expect(apiConfig.SLOW_REQUEST_THRESHOLD_MS).toBe(1500);
  });
});

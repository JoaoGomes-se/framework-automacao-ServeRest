const request = require("supertest");
const { randomUUID } = require("crypto");
const {
  BASE_URL,
  TIMEOUT,
  SLOW_REQUEST_THRESHOLD_MS,
  RETRY_ATTEMPTS,
  RETRY_BACKOFF_MS,
} = require("../config/api");
const { logger } = require("./logger");
const {
  ApiTimeoutError,
  NetworkError,
  UnexpectedStatusError,
  InvalidResponseBodyError,
} = require("./errors");

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class ManagedRequest {
  constructor(manager, method, endpoint) {
    this.manager = manager;
    this.methodName = method;
    this.endpoint = endpoint;
    this.calls = [];
    this.correlationId = randomUUID();
    this.preview = manager.createRequest(method, endpoint, this.correlationId);
    this.proxy = new Proxy(this, {
      get: (target, property) => {
        if (property === "then") return target.then.bind(target);
        if (property in target) return target[property];
        const value = target.preview[property];
        if (typeof value !== "function") return value;
        return (...args) => {
          target.calls.push([property, args]);
          value.apply(target.preview, args);
          return target.proxy;
        };
      },
    });
    return this.proxy;
  }

  async then(resolve, reject) {
    try {
      const response = await this.manager.execute(this);
      return resolve ? resolve(response) : response;
    } catch (error) {
      if (reject) return reject(error);
      throw error;
    }
  }
}

class RequestManager {
  static #instance = null;

  constructor() {
    if (RequestManager.#instance) {
      throw new Error(
        "Instância já existente. Utilize RequestManager.getInstance() para obter a instância única."
      );
    }
    this.baseUrl = BASE_URL;
    this.timeoutMs = TIMEOUT;
    this.slowRequestThresholdMs = SLOW_REQUEST_THRESHOLD_MS;
    this.retryAttempts = RETRY_ATTEMPTS;
    this.retryBackoffMs = RETRY_BACKOFF_MS;
    this.authToken = null;
    this.defaultHeaders = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  static getInstance() {
    if (!RequestManager.#instance) RequestManager.#instance = new RequestManager();
    return RequestManager.#instance;
  }

  static resetInstance() {
    RequestManager.#instance = null;
  }

  setAuthToken(token) { this.authToken = token; }
  getAuthToken() { return this.authToken; }
  clearAuthToken() { this.authToken = null; }

  createRequest(method, endpoint, correlationId) {
    const req = request(this.baseUrl)[method.toLowerCase()](endpoint).timeout(this.timeoutMs);
    for (const [key, value] of Object.entries(this.defaultHeaders)) req.set(key, value);
    req.set("X-Correlation-ID", correlationId);
    if (this.authToken) req.set("Authorization", this.authToken);

    const startTime = Date.now();
    req.on("response", (res) => this.#logResponse(method, endpoint, correlationId, startTime, res));
    return req;
  }

  #logResponse(method, endpoint, correlationId, startTime, response) {
    const duration = Date.now() - startTime;
    const moduleName = endpoint.split("/").filter(Boolean)[0] || "api";
    const level = response.status >= 500 ? "error" : response.status >= 400 ? "warn" : "info";
    const context = `correlationId=${correlationId} ${method} ${endpoint} status=${response.status}`;
    logger.log({
      level,
      module: moduleName,
      message: `${context} finalizado em ${duration}ms`,
    });
    if (response.status === 429) {
      const retryAfter = response.headers && response.headers["retry-after"];
      logger.log({
        level: "warn",
        module: moduleName,
        message: `Rate limit atingido (HTTP 429) em ${method} ${endpoint} após ${duration}ms${retryAfter ? ` | Retry-After: ${retryAfter}` : ""} | correlationId=${correlationId}`,
      });
    }
    if (duration > this.slowRequestThresholdMs) {
      logger.log({
        level: "warn",
        module: moduleName,
        message: `Requisição lenta detectada em ${method} ${endpoint}: ${duration}ms (limite: ${this.slowRequestThresholdMs}ms) | status=${response.status} | correlationId=${correlationId}`,
      });
    }
  }

  async execute(managed) {
    const { methodName, endpoint, calls, correlationId } = managed;
    const maxAttempts = methodName === "GET" ? this.retryAttempts + 1 : 1;
    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const req = this.createRequest(methodName, endpoint, correlationId);
      for (const [method, args] of calls) req[method](...args);
      try {
        const response = await req;
        const hasExplicitStatusExpectation = calls.some(
          ([method, args]) => method === "expect" && typeof args[0] === "number"
        );
        if (!hasExplicitStatusExpectation && response.status >= 400) {
          throw new UnexpectedStatusError(
            `Resposta HTTP inesperada: ${response.status} em ${methodName} ${endpoint}`,
            { status: response.status, body: response.body, context: { method: methodName, endpoint, correlationId } }
          );
        }
        if (response.status < 500 || attempt === maxAttempts) return response;
        lastError = new UnexpectedStatusError(`Erro HTTP ${response.status}`, {
          status: response.status,
          body: response.body,
          context: { method: methodName, endpoint, correlationId },
        });
      } catch (error) {
        if (error instanceof UnexpectedStatusError) lastError = error;
        else if (error.timeout || ["ETIMEDOUT", "ECONNABORTED"].includes(error.code)) {
          lastError = new ApiTimeoutError(`Timeout em ${methodName} ${endpoint}`, {
            cause: error,
            context: { method: methodName, endpoint, correlationId },
          });
        } else if (error.parse || error.status && /parse|JSON/i.test(error.message || "")) {
          lastError = new InvalidResponseBodyError(`Corpo inválido em ${methodName} ${endpoint}`, {
            cause: error,
            context: { method: methodName, endpoint, correlationId },
          });
        } else if (error.status) {
          lastError = new UnexpectedStatusError(
            `Resposta HTTP inesperada: ${error.status} em ${methodName} ${endpoint}`,
            { cause: error, status: error.status, body: error.response && error.response.body,
              context: { method: methodName, endpoint, correlationId } }
          );
        } else {
          lastError = new NetworkError(`Falha de rede em ${methodName} ${endpoint}`, {
            cause: error,
            context: { method: methodName, endpoint, correlationId },
          });
        }
      }

      const retryable =
        lastError instanceof ApiTimeoutError ||
        lastError instanceof NetworkError ||
        lastError instanceof InvalidResponseBodyError ||
        (lastError instanceof UnexpectedStatusError && lastError.status >= 500);

      logger.warn({
        module: endpoint.split("/").filter(Boolean)[0] || "api",
        message: `correlationId=${correlationId} ${methodName} ${endpoint} tentativa ${attempt}/${maxAttempts} falhou: ${lastError.message}`,
      });
      if (!retryable || attempt === maxAttempts) break;
      await delay(this.retryBackoffMs * 2 ** (attempt - 1));
    }

    logger.error({
      module: endpoint.split("/").filter(Boolean)[0] || "api",
      message: `correlationId=${correlationId} ${methodName} ${endpoint} falhou definitivamente: ${lastError.message}`,
    });
    throw lastError;
  }

  get(endpoint) { return new ManagedRequest(this, "GET", endpoint); }
  post(endpoint) { return new ManagedRequest(this, "POST", endpoint); }
  put(endpoint) { return new ManagedRequest(this, "PUT", endpoint); }
  delete(endpoint) { return new ManagedRequest(this, "DELETE", endpoint); }
}

module.exports = RequestManager;

const path = require("path");
const dotenv = require("dotenv");

const envFile = process.env.ENV_FILE || ".env";
dotenv.config({ path: path.resolve(process.cwd(), envFile), quiet: true });

const ENV = process.env.NODE_ENV || "test";
const BASE_URL = process.env.BASE_URL || "https://serverest.dev";
const TIMEOUT = Number(process.env.REQUEST_TIMEOUT) || 15000;
const RETRY_ATTEMPTS = Number(process.env.REQUEST_RETRY_ATTEMPTS) || 2;
const RETRY_BACKOFF_MS = Number(process.env.REQUEST_RETRY_BACKOFF_MS) || 100;
const SLOW_REQUEST_THRESHOLD_MS = Number(process.env.SLOW_REQUEST_THRESHOLD_MS) || 2000;
const LOG_LEVEL = process.env.LOG_LEVEL || "info";
const CREDENTIALS = {
  email: process.env.ADMIN_EMAIL || "fulano@qa.com",
  password: process.env.ADMIN_PASSWORD || "teste",
};

module.exports = {
  ENV,
  BASE_URL,
  TIMEOUT,
  RETRY_ATTEMPTS,
  RETRY_BACKOFF_MS,
  SLOW_REQUEST_THRESHOLD_MS,
  LOG_LEVEL,
  CREDENTIALS,
};

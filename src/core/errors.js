class FrameworkError extends Error {
  constructor(message, { cause, context = {} } = {}) {
    super(message, { cause });
    this.name = new.target.name;
    this.context = context;
  }
}

class ApiTimeoutError extends FrameworkError {}
class NetworkError extends FrameworkError {}
class UnexpectedStatusError extends FrameworkError {
  constructor(message, options = {}) {
    super(message, options);
    this.status = options.status;
    this.body = options.body;
  }
}
class InvalidResponseBodyError extends FrameworkError {}
class SchemaValidationError extends FrameworkError {
  constructor(message, options = {}) {
    super(message, options);
    this.errors = options.errors || [];
  }
}

module.exports = {
  FrameworkError,
  ApiTimeoutError,
  NetworkError,
  UnexpectedStatusError,
  InvalidResponseBodyError,
  SchemaValidationError,
};

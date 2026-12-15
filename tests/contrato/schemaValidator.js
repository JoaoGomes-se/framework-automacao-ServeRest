const Ajv = require("ajv");
const { SchemaValidationError } = require("../../src/core/errors");

const ajv = new Ajv({ allErrors: true, jsonPointers: true });

function validateSchema(data, schema) {
  const validate = ajv.compile(schema);
  const valid = validate(data);

  return {
    valid,
    errors: (validate.errors || []).map((error) => ({
      path: error.dataPath || "/",
      message: error.message,
    })),
  };
}

function expectResponseSchema(response, schema, label) {
  const result = validateSchema(response.body, schema);
  const details = result.errors.map((error) => `${error.path} ${error.message}`).join("; ");

  if (!result.valid) {
    throw new SchemaValidationError(`${label} não corresponde ao esquema: ${details}`, {
      errors: result.errors,
    });
  }
}

module.exports = { expectResponseSchema, validateSchema };

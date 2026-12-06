const loginSuccess = require("./schemas/login-success.schema.json");

const successMessage = {
  type: "object",
  required: ["message"],
  properties: {
    message: { type: "string", minLength: 1 },
  },
  additionalProperties: true,
};

const createdResource = {
  type: "object",
  required: ["message", "_id"],
  properties: {
    message: { const: "Cadastro realizado com sucesso" },
    _id: { type: "string", minLength: 1 },
  },
  additionalProperties: false,
};

const errorMessage = {
  type: "object",
  required: ["message"],
  properties: {
    message: { type: "string", minLength: 1 },
  },
  additionalProperties: true,
};

module.exports = {
  loginSuccess,
  loginError: errorMessage,
  userCreated: createdResource,
  userDetails: {
    type: "object",
    required: ["_id", "nome", "email", "password", "administrador"],
    properties: {
      _id: { type: "string", minLength: 1 },
      nome: { type: "string", minLength: 1 },
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 1 },
      administrador: { enum: ["true", "false"] },
    },
    additionalProperties: false,
  },
  userList: {
    type: "object",
    required: ["quantidade", "usuarios"],
    properties: {
      quantidade: { type: "integer", minimum: 0 },
      usuarios: { type: "array", items: { $ref: "#/definitions/userDetails" } },
    },
    definitions: {
      userDetails: {
        type: "object",
        required: ["_id", "nome", "email", "password", "administrador"],
        properties: {
          _id: { type: "string" },
          nome: { type: "string" },
          email: { type: "string", format: "email" },
          password: { type: "string" },
          administrador: { enum: ["true", "false"] },
        },
      },
    },
    additionalProperties: false,
  },
  duplicateUser: {
    type: "object",
    required: ["message"],
    properties: {
      message: { const: "Este email já está sendo usado" },
    },
    additionalProperties: false,
  },
  productCreated: createdResource,
  productDetails: {
    type: "object",
    required: ["_id", "nome", "preco", "descricao", "quantidade"],
    properties: {
      _id: { type: "string", minLength: 1 },
      nome: { type: "string", minLength: 1 },
      preco: { type: "number", minimum: 0 },
      descricao: { type: "string" },
      quantidade: { type: "integer", minimum: 0 },
    },
    additionalProperties: false,
  },
  productList: {
    type: "object",
    required: ["quantidade", "produtos"],
    properties: {
      quantidade: { type: "integer", minimum: 0 },
      produtos: { type: "array", items: { $ref: "#/definitions/productDetails" } },
    },
    definitions: {
      productDetails: {
        type: "object",
        required: ["_id", "nome", "preco", "descricao", "quantidade"],
        properties: {
          _id: { type: "string" },
          nome: { type: "string" },
          preco: { type: "number", minimum: 0 },
          descricao: { type: "string" },
          quantidade: { type: "integer", minimum: 0 },
        },
      },
    },
    additionalProperties: false,
  },
  invalidProduct: {
    type: "object",
    required: ["preco"],
    properties: {
      preco: { type: "string", minLength: 1 },
    },
    additionalProperties: true,
  },
  cartCreated: createdResource,
  cartCancelled: successMessage,
  authenticationError: {
    type: "object",
    required: ["message"],
    properties: {
      message: {
        const: "Token de acesso ausente, inválido, expirado ou usuário do token não existe mais",
      },
    },
    additionalProperties: false,
  },
};

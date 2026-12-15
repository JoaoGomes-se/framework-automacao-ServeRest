# ADR-001: Linguagem e cliente HTTP

- **Status:** Aceito / estado atual
- **Contexto:** O projeto automatiza chamadas a uma API REST e precisa de uma linguagem/runtime, um executor de testes e um cliente HTTP integrável aos testes.
- **Decisão observada:** O framework usa JavaScript em Node.js, CommonJS, Jest e Supertest. Jest executa os cenários; Supertest constrói/envia as requisições HTTP no `RequestManager`.
- **Consequências:** Serviços podem retornar objetos de requisição Supertest, que os testes completam com `.send()`, `.query()` e asserções de resposta. As dependências e scripts ficam declarados em `package.json`.
- **Evidência no repositório:** `package.json`, `jest.config.js`, `src/core/requestManager.js`.

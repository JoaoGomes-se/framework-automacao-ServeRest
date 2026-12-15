# Framework de Automação de Testes de API: ServeRest

Framework de automação de testes de API da [ServeRest](https://serverest.dev), desenvolvido pela equipe QAtapimbas na Jala University, na disciplina de Engenharia de Qualidade de Software 3.

## Tecnologias

Node.js, Jest, Supertest, Ajv, Winston, ESLint e Prettier.

## Arquitetura

O projeto é dividido em quatro camadas. Cada camada só conhece a que está logo abaixo dela.

| Camada | Pastas | Responsabilidade |
| --- | --- | --- |
| Testes | `tests/` | Cenários e asserções |
| Serviços e lógica de negócio | `src/services/` | Operações para login, usuários, produtos e carrinhos |
| Cliente HTTP | `src/core/requestManager.js` | Requisições via Supertest e configuração HTTP |
| Utilitários, configuração e dados | `src/helpers/`, `src/config/`, `src/data/`, `src/core/context.js`, `src/core/logger.js` | Dados, ambiente, contexto e logging |

Diagramas C4, UML e visão das quatro camadas em [docs/architecture](docs/architecture/README.md). Decisões de arquitetura em [docs/adr](docs/adr/README.md).

## Organização dos testes

| Tipo       | Pasta              | Arquivos atuais                                                                                                         |
| ---------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Unitários  | `tests/unitarios`  | `apiConfig.test.js`, `context.test.js`, `logger.test.js`, `requestManager.test.js`, `services.test.js`, `utils.test.js` |
| Funcionais | `tests/funcionais` | `01_login.test.js`, `02_usuarios.test.js`, `03_produtos.test.js`, `getUsuarios.test.js`, `postLogin.test.js`            |
| Contrato   | `tests/contrato`   | `api.contract.test.js`, `schemas.js`, `schemaValidator.js`                                                              |
| Integração | `tests/integracao` | `04_carrinhos.test.js`                                                                                                  |
| E2E        | `tests/e2e`        | `fluxoCompraCompleto.test.js`                                                                                           |

Os testes unitários não chamam a API. Os testes funcionais, de contrato, de integração e E2E usam a ServeRest configurada em `BASE_URL` (por padrão, `https://serverest.dev`). O `RequestManager` registra nos logs alertas de limite de taxa (`HTTP 429`) e de requisições acima do limite `SLOW_REQUEST_THRESHOLD_MS` (padrão `2000` ms). Os scripts por tipo usam `--runInBand` para executar sequencialmente.

## Como executar

```bash
git clone https://github.com/JoaoGomes-se/framework-automacao-ServeRest.git
cd framework-automacao-ServeRest
npm install
npm test
npm run test:unit
npm run test:funcional
npm run test:contrato
npm run test:integracao
npm run test:e2e
npm run test:smoke
npm run test:coverage
npm run schema:update
```

## Qualidade de código

```bash
npm run lint
npm run format
```

Regras do linter e registro da última execução em [docs/qualidade-de-codigo.md](docs/qualidade-de-codigo.md). As [convenções de uso do logger](docs/convencoes-logger.md) definem os níveis, o formato e os dados permitidos nos logs.

## Como contribuir

Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Equipe

João Victor Gomes de Araújo, Jônatas Pereira da Silva, Kaio De Jesus Dias e Enio Martins.

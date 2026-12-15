# Arquitetura do framework ServeRest

Esta documentação descreve o código existente no repositório. Ela não representa componentes da API ServeRest nem funcionalidades futuras.

## Diagramas

- [Contexto C4](./c4-context.md): atores, framework e API externa.
- [Containers C4](./c4-containers.md): testes, aplicação Node.js e seus módulos principais.
- [Classes UML](./class-diagram.md): serviços, cliente HTTP, contexto e configuração.
- [Singleton do RequestManager](./request-manager-singleton.md): ciclo de obtenção da instância única.

## Camadas observadas

| Camada | Código | Responsabilidade observada |
| --- | --- | --- |
| 1. Testes | `tests/` | Cenários unitários, funcionais, de contrato, integração e E2E. |
| 2. Serviços e lógica de negócio | `src/services/` | Monta operações de login, usuários, produtos e carrinhos sobre o cliente HTTP. |
| 3. Cliente HTTP | `src/core/requestManager.js` | Singleton que configura chamadas Supertest, cabeçalhos, timeout, token e logs de resposta. |
| 4. Utilitários, configuração e dados de teste | `src/helpers/`, `src/config/`, `src/data/`, `src/core/context.js`, `src/core/logger.js` | Geração de dados, configuração ambiental, schemas OpenAPI, contexto de execução e logging. |

Os testes de contrato também têm schemas e validador sob `tests/contrato`. O arquivo `src/data/openapi_schemas.json` é dado versionado; o script `src/helpers/fetchSchema.js` atualiza esse arquivo a partir da especificação remota.

## Fluxo de dependências

Os testes chamam os serviços; os serviços usam o RequestManager; o RequestManager usa Supertest e lê configuração. Utilitários e contexto são consumidos por testes e serviços conforme necessário. O logger é usado pelo RequestManager. Não há banco de dados ou servidor ServeRest hospedado neste repositório: os testes não unitários enviam requisições à URL configurada, cujo padrão é `https://serverest.dev`.

As decisões documentadas estão em [ADRs](../adr/README.md). Elas registram o estado observado e podem ser atualizadas quando o código mudar.

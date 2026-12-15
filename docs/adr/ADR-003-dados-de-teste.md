# ADR-003: Estratégia de dados de teste

- **Status:** Aceito / estado atual
- **Contexto:** Cenários contra uma API compartilhada podem colidir quando cadastram recursos com valores repetidos; credenciais e URL também variam por ambiente.
- **Decisão observada:** A estratégia é híbrida. `src/config/api.js` lê `.env`/`ENV_FILE` e permite sobrescrever URL, timeout, nível de log e credenciais, mantendo valores padrão. `src/helpers/utils.js` gera emails e nomes de produto com timestamp e número aleatório. Os testes também usam payloads, IDs e valores fixos quando o cenário requer previsibilidade. Schemas de contrato ficam versionados.
- **Consequências:** Dados gerados reduzem colisões para certos cadastros, mas não tornam todos os testes isolados ou idempotentes: existem valores fixos e testes que dependem de dados/estado da API externa. Segredos de ambientes devem ser fornecidos fora do controle de versão.
- **Evidência no repositório:** `src/config/api.js`, `src/helpers/utils.js`, `src/data/openapi_schemas.json`, `tests/`.

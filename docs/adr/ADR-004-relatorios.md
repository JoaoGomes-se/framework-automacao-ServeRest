# ADR-004: Ferramentas de relatório

- **Status:** Aceito / estado atual
- **Contexto:** A equipe precisa dos resultados de execução para leitura local e integração com ferramentas de CI, além de medir cobertura do código de produção.
- **Decisão observada:** Jest é o executor e a ferramenta de cobertura. `jest.config.js` configura reporters `jest-junit` e `jest-html-reporter` com saídas em `reports/`; cobertura textual, LCOV e HTML é configurada em `coverage/`. Winston grava logs por execução em `logs/`.
- **Consequências:** Resultados podem ser consumidos como JUnit XML e lidos como HTML; a cobertura pode ser visualizada localmente ou usada por ferramentas compatíveis com LCOV. Os diretórios gerados são ignorados pelo Git.
- **Evidência no repositório:** `package.json`, `jest.config.js`, `src/core/logger.js`, `.gitignore`.

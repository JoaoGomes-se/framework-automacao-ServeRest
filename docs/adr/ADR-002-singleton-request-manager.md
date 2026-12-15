# ADR-002: Singleton para o RequestManager

- **Status:** Aceito / estado atual
- **Contexto:** Os serviços precisam compartilhar configuração HTTP e estado de autenticação sem construir clientes independentes a cada operação.
- **Decisão observada:** `RequestManager` implementa Singleton via campo estático privado, `getInstance()` e bloqueio de construção duplicada. O cliente mantém URL, timeout, cabeçalhos padrão e token. `resetInstance()` existe para isolamento dos testes.
- **Consequências:** Serviços compartilham o mesmo token mantido pelo cliente. Testes que dependem do estado global devem limpar ou reinicializar o Singleton.
- **Evidência no repositório:** `src/core/requestManager.js`, `tests/unitarios/requestManager.test.js`, construtores em `src/services/`.

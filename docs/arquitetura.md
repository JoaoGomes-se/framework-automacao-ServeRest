# Arquitetura do framework de automação

![Diagrama das quatro camadas do framework](arquitetura.png)

```mermaid
flowchart TD
    A[Camada de testes<br/>Cenários e asserções] --> B[Camada de serviços<br/>Login, usuários, produtos, carrinhos]
    B --> C[Camada de núcleo<br/>Request Manager, logger, contexto]
    C --> D[Camada de configuração e dados<br/>Ambientes, massas de dados]
```

## Camadas

- **Testes (`tests/`)**: descrevem cenários, preparam pré-condições e verificam respostas. Os testes existentes permanecem nessa pasta para preservar os comandos e a estrutura atual do projeto.
- **Serviços (`src/services/`)**: oferecem operações de negócio reutilizáveis para login, usuários, produtos e carrinhos. Não devem conter asserções de teste.
- **Núcleo (`src/core/`)**: concentra recursos transversais, como o Request Manager, logger e contexto da execução. Os serviços usam o núcleo para interagir com a API.
- **Configuração e dados (`src/config/`)**: reúne configuração de ambientes e geração de massas de dados. O núcleo lê essa configuração; dados sensíveis devem vir do ambiente e não ser registrados em logs.

## Regra de dependência

Testes chamam serviços; serviços chamam o núcleo; o núcleo lê configuração e dados. Nenhuma camada chama uma camada acima dela. Configuração e dados não dependem das camadas superiores.

## Organização atual

Os testes estão organizados por tipo em `tests/unitarios`, `tests/funcionais`, `tests/contrato` e `tests/integracao`. Os serviços e o núcleo permanecem em `src/services` e `src/core`; utilitários e configuração permanecem em `src/helpers` e `src/config`.

const fs = require("fs");
const path = require("path");

const junitPath = path.resolve(process.cwd(), "reports", "junit.xml");
const summaryPath = process.env.GITHUB_STEP_SUMMARY;

if (!summaryPath) {
  process.exit(0);
}

if (!fs.existsSync(junitPath)) {
  fs.appendFileSync(
    summaryPath,
    "## Relatório de Execução\n\n> Arquivo `reports/junit.xml` não encontrado.\n"
  );
  process.exit(0);
}

const xml = fs.readFileSync(junitPath, "utf8");
const rootMatch = xml.match(
  /<testsuites[^>]*tests="(\d+)"[^>]*failures="(\d+)"[^>]*errors="(\d+)"[^>]*time="([^"]+)"/
);

const total = rootMatch ? Number(rootMatch[1]) : 0;
const failures = rootMatch ? Number(rootMatch[2]) : 0;
const errors = rootMatch ? Number(rootMatch[3]) : 0;
const time = rootMatch ? rootMatch[4] : "0";
const passed = Math.max(0, total - failures - errors);
const status = failures + errors === 0 ? "Aprovada" : "Reprovada";

const lines = [
  "## Resumo de Execução e Monitoramento — ServeRest",
  "",
  "| Indicador | Valor |",
  "| --- | --- |",
  `| Status | ${status} |`,
  `| Total de testes | ${total} |`,
  `| Aprovados | ${passed} |`,
  `| Falhas / Erros | ${failures + errors} |`,
  `| Tempo total (s) | ${time} |`,
  "",
  "Os relatórios completos (`reports/test-report.html`, `reports/junit.xml`), cobertura (`coverage/`) e logs (`logs/`) estão disponíveis no artefato **relatorios-e-cobertura**.",
  "",
];

fs.appendFileSync(summaryPath, lines.join("\n"));

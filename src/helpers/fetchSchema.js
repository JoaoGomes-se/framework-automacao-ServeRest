/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const https = require("https");
const { BASE_URL } = require("../config/api");

const CANDIDATE_ENDPOINTS = ["/swagger.json", "/openapi.json", "/api-docs"];

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} em ${url}`));
        }
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(new Error(`Resposta não é JSON válido em ${url}: ${err.message}`));
          }
        });
      })
      .on("error", reject);
  });
}

async function extrairEsquemasOpenAPI() {
  let spec = null;
  let origem = null;

  for (const endpoint of CANDIDATE_ENDPOINTS) {
    const url = `${BASE_URL}${endpoint}`;
    try {
      spec = await fetchJson(url);
      origem = url;
      break;
    } catch {
      // Tenta o próximo endpoint padrão OpenAPI
    }
  }

  if (!spec || !spec.paths) {
    throw new Error("Não foi possível obter a especificação OpenAPI JSON da ServeRest.");
  }

  const resumoContrato = {
    geradoEm: new Date().toISOString(),
    origem,
    titulo: spec.info?.title || "ServeRest API",
    versao: spec.info?.version || "desconhecida",
    totalRotas: Object.keys(spec.paths).length,
    operacoes: Object.entries(spec.paths).flatMap(([rota, metodos]) =>
      Object.entries(metodos).map(([metodo, detalhes]) => ({
        operacao: `${metodo.toUpperCase()} ${rota}`,
        statusDocumentados: Object.keys(detalhes.responses || {}),
        possuiRequestBody: Boolean(detalhes.requestBody),
      }))
    ),
    schemasComponentes: spec.components?.schemas || {},
  };

  const outputPath = path.resolve(__dirname, "../data/openapi_schemas.json");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(resumoContrato, null, 2), "utf-8");

  console.log(`Esquema OpenAPI extraído com sucesso de: ${origem}`);
  console.log(`Total de operações mapeadas: ${resumoContrato.operacoes.length}`);
  console.log(`Arquivo salvo em: ${outputPath}`);
}

if (require.main === module) {
  extrairEsquemasOpenAPI().catch((err) => {
    console.error("Falha ao extrair esquema OpenAPI:", err.message);
    process.exit(1);
  });
}

module.exports = { extrairEsquemasOpenAPI };

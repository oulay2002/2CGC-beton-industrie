// scripts/n8n-prompt.mjs — Regenere le prompt de l'agent IA WhatsApp (n8n)
// depuis les modules catalogue, livraisons et entreprise, et l'ecrit dans
// n8n/workflow_2cgc_whatsapp_agent.json. Le test tests/n8n-workflow.test.ts
// verifie que le fichier est a jour.
//
//   node --conditions=react-server --no-warnings scripts/n8n-prompt.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { composerPromptAgentN8n } from "../src/lib/n8n-prompt.ts";

const chemin = new URL("../n8n/workflow_2cgc_whatsapp_agent.json", import.meta.url);
const w = JSON.parse(readFileSync(chemin, "utf-8"));
const agent = w.nodes.find((n) => n.type === "@n8n/n8n-nodes-langchain.agent");
agent.parameters.options.systemInstruction = composerPromptAgentN8n();
writeFileSync(chemin, JSON.stringify(w, null, 2) + "\n");
console.log("prompt ecrit dans", chemin.pathname);

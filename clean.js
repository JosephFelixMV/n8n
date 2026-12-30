// Usage: node clean.js <raw export folder> <output folder> [name prefix]
// Runs inside the n8n container. Names each file after its workflow, drops owner
// details and pinned test data, and skips workflows that seem to contain a secret.
const fs = require('fs');
const path = require('path');
const [src, out, prefix = ''] = process.argv.slice(2);

const SECRETS = [
  [/(discord(app)?\.com\/api\/webhooks\/|hooks\.slack\.com\/services\/)\w+/i, 'chat webhook URL'],
  [/\bBearer\s+[A-Za-z0-9._-]{12,}/, 'bearer token'],
  [/\bsk-[A-Za-z0-9_-]{16,}/, 'API key (sk-...)'],
  [/\bAIza[A-Za-z0-9_-]{30,}/, 'Google API key'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_\w{20,}/, 'GitHub token'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./, 'JWT'],
];

fs.mkdirSync(out, { recursive: true });
const used = new Set();
let saved = 0;
let blocked = 0;

for (const file of fs.readdirSync(src).filter((f) => f.endsWith('.json')).sort()) {
  const wf = JSON.parse(fs.readFileSync(path.join(src, file), 'utf8'));
  if (wf.isArchived || !wf.name.toLowerCase().startsWith(prefix.toLowerCase())) continue;

  const clean = {
    id: wf.id,
    name: wf.name,
    nodes: wf.nodes,
    connections: wf.connections,
    settings: wf.settings || {},
    active: false,
  };
  const text = JSON.stringify(clean, null, 2) + '\n';

  const hits = SECRETS.filter(([re]) => re.test(text)).map(([, label]) => label);
  if (hits.length) {
    console.error(`SKIPPED "${wf.name}": contains ${hits.join(', ')}. Move it into an n8n credential.`);
    blocked++;
    continue;
  }

  let slug = wf.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'workflow';
  if (used.has(slug)) slug += `-${wf.id}`;
  used.add(slug);
  fs.writeFileSync(path.join(out, `${slug}.json`), text);
  console.log(`saved ${slug}.json`);
  saved++;
}

if (!saved && !blocked) console.error('No workflows matched.');
process.exitCode = saved && !blocked ? 0 : 1;

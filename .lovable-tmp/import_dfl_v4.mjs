import fs from 'fs';
const NEW_URLS = [
  'https://www.dentalcremer.com.br/silicone-de-condensac-o-clonage-fluido-nova-dfl.html',
  'https://www.dentalcremer.com.br/clareador-dental-total-blanc-one-step-35-1-paciente-dfl-152356.html',
  'https://www.dentalcremer.com.br/clareador-total-blanc-home-c-nova-dfl-dc10403.html',
  'https://www.dentalcremer.com.br/silicone-de-adic-o-futura-ad-dfl-dc10671.html',
];
let src = fs.readFileSync('.lovable-tmp/import_dfl.mjs','utf8');
src = src.replace(
  /async function collectUrls\(\)\{[\s\S]*?return \[\.\.\.set\];\s*\}/,
  `async function collectUrls(){ return ${JSON.stringify(NEW_URLS)}; }`
);
const tmp = '.lovable-tmp/_import_dfl_runtime4.mjs';
fs.writeFileSync(tmp, src);
await import('../' + tmp);

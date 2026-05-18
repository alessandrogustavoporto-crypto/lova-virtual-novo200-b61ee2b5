// Importa os DFL faltantes (URLs específicas)
import fs from 'fs';
// Sobrescreve collectUrls fazendo monkey-patch via env
const NEW_URLS = [
  'https://www.dentalcremer.com.br/adesivo-vega-ortho-uv-alpha-etch-dfl-109847.html',
  'https://www.dentalcremer.com.br/anestesico-prilonest-3-dfl-237634.html',
  'https://www.dentalcremer.com.br/barreira-gengival-total-blanc-dfl-117678.html',
  'https://www.dentalcremer.com.br/dessensibilizante-total-blanc-office-2-dfl-394733.html',
  'https://www.dentalcremer.com.br/fluor-em-gel-flugel-dfl-375732.html',
  'https://www.dentalcremer.com.br/fluor-em-gel-fluor-gel-dfl-375718.html',
  'https://www.dentalcremer.com.br/ionomero-de-vidro-restaurador-vitro-molar-dfl-480115.html',
  'https://www.dentalcremer.com.br/resina-orion-dfl-dc26637.html',
  'https://www.dentalcremer.com.br/resina-sigma-flow-dfl-dc26638.html',
  'https://www.dentalcremer.com.br/resina-sirius-z-dfl-dc26639.html',
  'https://www.dentalcremer.com.br/tira-de-lixa-de-aco-dfl-dc25874.html',
  'https://www.dentalcremer.com.br/grampo-para-isolamento-ks-dent-dfl-dc27362.html',
  'https://www.dentalcremer.com.br/clareador-total-blanc-home-c-nova-dfl-dc10403.html',
];

// Carrega o script original como texto, substitui collectUrls e executa via dynamic import
let src = fs.readFileSync('.lovable-tmp/import_dfl.mjs','utf8');
src = src.replace(
  /async function collectUrls\(\)\{[\s\S]*?return \[\.\.\.set\];\s*\}/,
  `async function collectUrls(){ return ${JSON.stringify(NEW_URLS)}; }`
);
const tmp = '.lovable-tmp/_import_dfl_runtime.mjs';
fs.writeFileSync(tmp, src);
await import('../' + tmp);

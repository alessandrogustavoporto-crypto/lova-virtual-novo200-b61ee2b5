import fs from 'fs';
const NEW_URLS = [
  'https://www.dentalcremer.com.br/agulha-gengival-unoject-dfl-dc26547.html',
  'https://www.dentalcremer.com.br/anestesico-topico-benzotop-20-dfl-220728.html',
];
let src = fs.readFileSync('.lovable-tmp/import_dfl.mjs','utf8');
src = src.replace(
  /async function collectUrls\(\)\{[\s\S]*?return \[\.\.\.set\];\s*\}/,
  `async function collectUrls(){ return ${JSON.stringify(NEW_URLS)}; }`
);
const tmp = '.lovable-tmp/_import_dfl_runtime3.mjs';
fs.writeFileSync(tmp, src);
await import('../' + tmp);

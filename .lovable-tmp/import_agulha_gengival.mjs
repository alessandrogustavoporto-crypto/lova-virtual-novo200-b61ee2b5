import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function fetchHtml(url){
  const { stdout } = await execFileP('curl',['-sL','--max-time','30','-A',UA,url],{ maxBuffer:60*1024*1024 });
  return stdout;
}

const set = new Set();
for (const u of [
  'https://www.dentalcremer.com.br/catalogsearch/result/?q=agulha+gengival&product_list_limit=96',
  'https://www.dentalcremer.com.br/catalogsearch/result/?q=agulha+gengival&product_list_limit=96&p=2',
  'https://www.dentalcremer.com.br/catalogsearch/result/?q=agulha+gengival&product_list_limit=96&p=3',
]){
  try {
    const html = await fetchHtml(u);
    for (const m of html.matchAll(/"@type":"Product"[^{]*?"url":"([^"]+)"/g)){
      let url = m[1].replace(/\\\//g,'/');
      url = url.replace(/^https?:\/\/www\.dentalcremer\.com\.br\/www\.dentalcremer\.com\.br\//,'https://www.dentalcremer.com.br/');
      set.add(url);
    }
    console.log(`fetched ${u} -> ${set.size}`);
  } catch(e){ console.error('err', u, String(e).slice(0,80)); }
}
const urls = [...set];
fs.writeFileSync('.lovable-tmp/agulha_urls.json', JSON.stringify(urls,null,2));
console.log('Total URLs:', urls.length);

// Now run modified DFL importer (no brand filter)
let src = fs.readFileSync('.lovable-tmp/import_dfl.mjs','utf8');
src = src.replace(
  /async function collectUrls\(\)\{[\s\S]*?return \[\.\.\.set\];\s*\}/,
  `async function collectUrls(){ return ${JSON.stringify(urls)}; }`
);
// Remove brand filter
src = src.replace(
  /if \(brand\.toUpperCase\(\) !== BRAND\) return \{ url, skip: `brand=\$\{brand\}` \};/,
  '// brand filter removed'
);
// Use brand from JSON-LD in payload
src = src.replace(
  /brand: 'DFL',/,
  "brand: r.brand || 'Sem marca',"
);
// Add brand to results
src = src.replace(
  /type: 'group',\s*name,/,
  "type: 'group', name, brand,"
);
src = src.replace(
  /url, type: 'simple', name,/,
  "url, type: 'simple', name, brand,"
);
// Change output file names
src = src.replace(/dfl_results\.json/g, 'agulha_results.json');
src = src.replace(/dfl_skipped\.json/g, 'agulha_skipped.json');

const tmp = '.lovable-tmp/_import_agulha_runtime.mjs';
fs.writeFileSync(tmp, src);
await import('../' + tmp);

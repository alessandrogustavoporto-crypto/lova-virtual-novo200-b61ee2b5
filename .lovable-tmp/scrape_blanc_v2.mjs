import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const UA='Mozilla/5.0';
const urls = [
  ['C16 - 1 Paciente','https://www.dentalcremer.com.br/clareador-total-blanc-home-c16-nova-dfl-394658.html'],
  ['C22 - 1 Seringa','https://www.dentalcremer.com.br/clareador-total-blanc-home-c22-1-seringa-dfl-156418.html'],
  ['C22 - 6 Seringas','https://www.dentalcremer.com.br/clareador-total-blanc-home-c22-6-seringas-dfl-156417.html'],
];
const out = [];
for (const [label,u] of urls) {
  const { stdout: h } = await execFileP('curl',['-sL','--max-time','35','-A',UA,u],{maxBuffer:80*1024*1024});
  const sku = (u.match(/-(\d+)\.html$/)||[])[1];
  const titleM = h.match(/<title>([^<]+)<\/title>/);
  const descM = h.match(/"description":"((?:\\.|[^"\\]){10,800})"/);
  const anvM = h.match(/Registro\s*ANVISA:?\s*([0-9.]+)/i);
  const imgs = [...new Set([...h.matchAll(/https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/(?:210|550)\/[a-z0-9\-]+\.jpg/gi)].map(m=>m[0]))].filter(x=>x.includes(sku) || x.includes('hsb'));
  const stockOk = /InStock/.test(h);
  // price: data-price-amount in product info
  const priceMatches = [...h.matchAll(/data-price-amount="([0-9.]+)"/g)].map(m=>parseFloat(m[1]));
  // R$ values
  const realPrices = [...h.matchAll(/R\$\s*([0-9]+,[0-9]{2})/g)].map(m=>parseFloat(m[1].replace(',','.'))).filter(p=>p>1 && p<10000);
  out.push({label, url:u, sku, title: titleM?.[1], descr: descM?.[1]?.replace(/\\u00e3/g,'ã').replace(/\\u00f3/g,'ó').replace(/\\u00e7/g,'ç').replace(/\\u00e1/g,'á').replace(/\\u00ed/g,'í').replace(/\\u00e9/g,'é').replace(/\\u00f4/g,'ô').replace(/\\u00e2/g,'â').replace(/\\u00fa/g,'ú').replace(/\\n/g,' ').replace(/\\"/g,'"'), anvisa: anvM?.[1], imgs, stock: stockOk, dataPriceAmount: priceMatches.slice(0,5), realPrices: realPrices.slice(0,10) });
}
console.log(JSON.stringify(out,null,2));

import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
const UA='Mozilla/5.0';
const urls = [
  'https://www.dentalcremer.com.br/clareador-total-blanc-home-c16-nova-dfl-394658.html',
  'https://www.dentalcremer.com.br/clareador-total-blanc-home-c22-1-seringa-dfl-156418.html',
  'https://www.dentalcremer.com.br/clareador-total-blanc-home-c22-6-seringas-dfl-156417.html',
];
for (const u of urls) {
  const { stdout: h } = await execFileP('curl',['-sL','--max-time','35','-A',UA,u],{maxBuffer:80*1024*1024});
  const title = (h.match(/<title>([^<]+)<\/title>/)||[])[1];
  const ldM = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  let prod=null;
  for (const m of ldM) { try { const j=JSON.parse(m[1]); const arr = Array.isArray(j)?j:[j]; for(const x of arr) if (x['@type']==='Product') prod=x; } catch{} }
  const anv = (h.match(/Registro\s*na\s*Anvisa[^0-9]*([0-9.\-]{6,})/i) || h.match(/Anvisa[:\s\-]*([0-9]{8,})/i));
  const imgs = [...new Set([...h.matchAll(/https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/(?:210|550)\/[a-z0-9\-]+\.jpg/gi)].map(m=>m[0]))];
  const priceM = h.match(/"price":"?([0-9.]+)"?/);
  const skuM = h.match(/"sku":"([^"]+)"/);
  const stockM = h.match(/"availability":"http:\/\/schema\.org\/(InStock|OutOfStock)"/);
  console.log('URL:', u);
  console.log(' title:', title);
  console.log(' name:', prod?.name);
  console.log(' sku:', prod?.sku || skuM?.[1]);
  console.log(' offer:', JSON.stringify(prod?.offers));
  console.log(' anvisa:', anv?.[1]);
  console.log(' img:', imgs[0]);
  console.log(' stock:', stockM?.[1]);
  console.log(' descr:', (prod?.description||'').slice(0,200));
  console.log('---');
}

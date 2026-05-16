import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
const execFileP = promisify(execFile);

const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function decode(s){return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));}

async function fetchHtml(url){
  const {stdout} = await execFileP('curl',['-sL','--max-time','25','-A',UA,url],{maxBuffer:30*1024*1024});
  return stdout;
}

function extractFirstProductUrl(html){
  const m = html.match(/<a[^>]+class="[^"]*product-item-link[^"]*"[^>]+href="([^"]+)"/i)
        || html.match(/href="(https:\/\/www\.dentalcremer\.com\.br\/[^"]+\.html)"[^>]*class="[^"]*product-item-link/i);
  return m ? decode(m[1]) : null;
}

function extractSubtitle(html){
  const m = html.match(/class="product attribute overview"[\s\S]*?<h2[^>]*class="value"[^>]*>([\s\S]*?)<\/h2>/i);
  if(!m) return null;
  let t = decode(m[1].replace(/<[^>]+>/g,'')).trim();
  t = t.replace(/\s*Ref[\.\:°º\s][\s\S]*$/i,'').trim();
  t = t.replace(/[\s\-–—.,;:]+$/,'').trim();
  return t || null;
}

const all = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await sb.from('products').select('id,name,brand').is('dentalcremer_url',null).range(from, from+999);
  if (error) { console.error(error); break; }
  if (!data || data.length === 0) break;
  all.push(...data);
  if (data.length < 1000) break;
}
console.log(`Total sem URL: ${all.length}`);

const results = {};
const failures = [];
let ok=0, miss=0, urlOk=0, subFail=0;

async function processOne(p, idx){
  try {
    const q = encodeURIComponent(`${p.name} ${p.brand||''}`.trim());
    const searchUrl = `https://www.dentalcremer.com.br/catalogsearch/result/?q=${q}`;
    const sh = await fetchHtml(searchUrl);
    const purl = extractFirstProductUrl(sh);
    if (!purl) { miss++; failures.push({id:p.id, name:p.name, reason:'no_search_result'}); return; }
    urlOk++;
    const ph = await fetchHtml(purl);
    const sub = extractSubtitle(ph);
    // Save URL regardless
    const upd = { dentalcremer_url: purl };
    if (sub) { upd.subtitle = sub; results[p.id]=sub; ok++; }
    else { subFail++; failures.push({id:p.id, name:p.name, url:purl, reason:'no_subtitle'}); }
    await sb.from('products').update(upd).eq('id', p.id);
    if (idx % 25 === 0) console.log(`[${idx}/${all.length}] urlOk=${urlOk} sub=${ok} semSub=${subFail} semResult=${miss}`);
  } catch(e) {
    miss++; failures.push({id:p.id, name:p.name, error:String(e).slice(0,120)});
  }
}

const CONCURRENCY = 8;
let cursor = 0;
async function worker(){ while(cursor < all.length){ const i = cursor++; await processOne(all[i], i+1); } }
await Promise.all(Array.from({length:CONCURRENCY}, worker));

fs.writeFileSync('.lovable-tmp/subtitles_search.json', JSON.stringify(results, null, 2));
fs.writeFileSync('.lovable-tmp/subtitles_search_failures.json', JSON.stringify(failures, null, 2));
console.log(`\nFinal: urlOk=${urlOk}, subtitulos=${ok}, semSubtitulo=${subFail}, semResultado=${miss}`);

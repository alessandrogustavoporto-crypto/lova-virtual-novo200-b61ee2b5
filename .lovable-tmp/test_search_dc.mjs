import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);

const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function decode(s){return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));}

async function fetchHtml(url){
  const {stdout} = await execFileP('curl',['-sL','--max-time','25','-A',UA,url],{maxBuffer:30*1024*1024});
  return stdout;
}

function extractFirstProductUrl(html){
  // Tenta pegar primeiro link de produto da busca - product-item-link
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

// Pega 8 produtos sem URL
const { data } = await sb.from('products').select('id,name,brand').is('dentalcremer_url',null).limit(8);
console.log(`Testando ${data.length} produtos:\n`);

for(const p of data){
  const q = encodeURIComponent(`${p.name} ${p.brand||''}`.trim());
  const searchUrl = `https://www.dentalcremer.com.br/catalogsearch/result/?q=${q}`;
  try{
    const sh = await fetchHtml(searchUrl);
    const purl = extractFirstProductUrl(sh);
    if(!purl){ console.log(`❌ ${p.name} → sem resultado`); continue; }
    const ph = await fetchHtml(purl);
    const sub = extractSubtitle(ph);
    console.log(`✅ ${p.name}`);
    console.log(`   → ${purl}`);
    console.log(`   subtitle: ${sub || '(nenhum)'}\n`);
  }catch(e){ console.log(`💥 ${p.name}: ${e.message}`); }
}

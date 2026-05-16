import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}

function extractSubtitle(html) {
  // <div class="product attribute overview">  <h2 class="value">...</h2></div>
  const m = html.match(/class="product attribute overview"[\s\S]*?<h2[^>]*class="value"[^>]*>([\s\S]*?)<\/h2>/i);
  if (!m) return null;
  let txt = decodeEntities(m[1].replace(/<[^>]+>/g, '')).trim();
  // Cortar tudo a partir de "Ref" (Ref:, Ref.:, ref nº, etc)
  txt = txt.replace(/\s*Ref[\.\:°º\s][\s\S]*$/i, '').trim();
  // Remove trailing pontuação solta
  txt = txt.replace(/[\s\-–—.,;:]+$/, '').trim();
  if (!txt) return null;
  return txt;
}

// Buscar todos os produtos com URL
const all = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await sb
    .from('products')
    .select('id, name, dentalcremer_url')
    .not('dentalcremer_url', 'is', null)
    .range(from, from + 999);
  if (error) { console.error(error); break; }
  if (!data || data.length === 0) break;
  all.push(...data);
  if (data.length < 1000) break;
}
console.log(`Total com URL: ${all.length}`);

const results = {};
const failures = [];
let ok = 0, miss = 0, updFail = 0;

async function processOne(p, idx) {
  try {
    const r = await fetch(p.dentalcremer_url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
      },
    });
    if (!r.ok) { failures.push({ id: p.id, url: p.dentalcremer_url, status: r.status }); miss++; return; }
    const html = await r.text();
    const sub = extractSubtitle(html);
    if (!sub) { miss++; failures.push({ id: p.id, name: p.name, reason: 'no_subtitle' }); return; }
    results[p.id] = sub;
    ok++;
    // Try update (will fail if coluna não existe)
    const { error: uerr } = await sb.from('products').update({ subtitle: sub }).eq('id', p.id);
    if (uerr) updFail++;
    if (idx % 20 === 0) console.log(`[${idx}/${all.length}] ok=${ok} miss=${miss} updFail=${updFail}`);
  } catch (e) {
    miss++;
    failures.push({ id: p.id, error: String(e).slice(0, 120) });
  }
}

// Concurrency simples
const CONCURRENCY = 8;
let cursor = 0;
async function worker() {
  while (cursor < all.length) {
    const i = cursor++;
    await processOne(all[i], i + 1);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

fs.writeFileSync('.lovable-tmp/subtitles.json', JSON.stringify(results, null, 2));
fs.writeFileSync('.lovable-tmp/subtitles_failures.json', JSON.stringify(failures, null, 2));
console.log(`\nFinal: ok=${ok}, sem subtitulo=${miss}, falhas update=${updFail}`);
console.log(`Arquivos: .lovable-tmp/subtitles.json (${Object.keys(results).length} entradas)`);

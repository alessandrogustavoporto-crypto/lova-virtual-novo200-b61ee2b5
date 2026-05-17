import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';

async function fetchHtml(url){
  const { stdout } = await execFileP('curl',['-sL','--max-time','30','-A',UA,url],{ maxBuffer:60*1024*1024 });
  return stdout;
}

// Extract the spConfig JSON object by brace-matching starting after `"spConfig":`
function extractSpConfig(html){
  let i = html.indexOf('"spConfig":');
  if (i < 0) i = html.indexOf('"jsonConfig":');
  if (i < 0) return null;
  let j = html.indexOf('{', i);
  if (j < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let k = j; k < html.length; k++){
    const c = html[k];
    if (inStr){
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else {
      if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}'){
        depth--;
        if (depth === 0){
          const raw = html.slice(j, k+1);
          try { return JSON.parse(raw); } catch(e){ return null; }
        }
      }
    }
  }
  return null;
}

// Build map sku -> combined label across all attributes
function buildSkuLabelMap(spConfig){
  if (!spConfig?.attributes) return {};
  const attrs = Object.values(spConfig.attributes);
  // pid -> { sku, parts: { attrId: label } }
  const pidInfo = {};
  for (const a of attrs){
    const skus = a.skus || {};
    for (const [pid, sku] of Object.entries(skus)){
      pidInfo[pid] = pidInfo[pid] || { sku, parts: [] };
      pidInfo[pid].sku = sku;
    }
    for (const opt of (a.options||[])){
      for (const pid of (opt.products||[])){
        pidInfo[pid] = pidInfo[pid] || { sku: skus[pid], parts: [] };
        pidInfo[pid].parts.push(opt.label);
      }
    }
  }
  const map = {};
  for (const info of Object.values(pidInfo)){
    if (info.sku) map[info.sku] = info.parts.join(' / ') || null;
  }
  return map;
}

// Get all FAVA products with variations
const { data: prods, error } = await sb
  .from('products')
  .select('id, name, dentalcremer_url')
  .eq('brand', 'FAVA')
  .eq('has_variations', true);
if (error) throw error;
console.log(`Produtos FAVA com variações: ${prods.length}`);

let okProd=0, failProd=0, updatedVars=0, skuMissed=0;
let idx=0;
for (const p of prods){
  idx++;
  if (!p.dentalcremer_url){ failProd++; continue; }
  try {
    const html = await fetchHtml(p.dentalcremer_url);
    const sp = extractSpConfig(html);
    if (!sp){ failProd++; console.log(`${idx}/${prods.length} ❌ sem spConfig: ${p.name}`); continue; }
    const skuMap = buildSkuLabelMap(sp);
    const { data: vars } = await sb.from('product_variations').select('id, sku, name').eq('product_id', p.id);
    for (const v of vars || []){
      const label = v.sku ? skuMap[v.sku] : null;
      if (!label){ skuMissed++; continue; }
      if (label !== v.name){
        const { error: ue } = await sb.from('product_variations').update({ name: label }).eq('id', v.id);
        if (!ue) updatedVars++;
      }
    }
    okProd++;
    if (idx % 10 === 0) console.log(`${idx}/${prods.length} ok=${okProd} fail=${failProd} updated=${updatedVars}`);
  } catch(e){
    failProd++;
    console.log(`${idx} 💥 ${p.name}: ${e.message}`);
  }
}
console.log(`\nFim. produtos ok=${okProd} fail=${failProd} | variações renomeadas=${updatedVars} | sku sem label=${skuMissed}`);

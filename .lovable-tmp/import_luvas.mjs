import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const url='https://twmgmucyokzjufeuqcux.supabase.co';
const key='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM';
const s=createClient(url,key,{auth:{persistSession:false}});
const data=JSON.parse(fs.readFileSync('/tmp/luva_final.json','utf-8'));

let ok=0, skip=0, errs=[];
for (const p of data) {
  // check if already exists by dentalcremer_url
  const { data: existing } = await s.from('products').select('id').eq('dentalcremer_url', p.url).maybeSingle();
  if (existing) { skip++; continue; }
  const hasVar = p.variations.length>0;
  const inStock = hasVar ? p.variations.some(v=>v.in_stock) : true;
  const images = [p.image, ...p.extra_images].filter(Boolean);
  const price = p.price;
  const promo = p.sale_price && p.sale_price < p.price ? p.sale_price : null;
  const insert = {
    name: p.name,
    description: p.subtitle || p.name,
    subtitle: p.subtitle || null,
    price,
    promo_price: promo,
    category: 'sem-categoria',
    brand: 'Sem marca',
    anvisa_code: p.anvisa,
    in_stock: inStock,
    images,
    has_variations: hasVar,
    dentalcremer_url: p.url,
  };
  const { data: inserted, error } = await s.from('products').insert(insert).select().single();
  if (error) { errs.push({sku:p.sku, error:error.message}); continue; }
  if (hasVar) {
    const vrows = p.variations.map((v,i)=>({
      product_id: inserted.id,
      name: v.name,
      price: v.price,
      promo_price: v.promo_price,
      in_stock: v.in_stock,
      display_order: i,
    }));
    const { error: ve } = await s.from('product_variations').insert(vrows);
    if (ve) errs.push({sku:p.sku, var_error:ve.message});
  }
  ok++;
  console.log('ok', p.sku, p.name.slice(0,60));
}
console.log('inserted:', ok, 'skipped (exists):', skip, 'errors:', errs.length);
if (errs.length) console.log(JSON.stringify(errs,null,2));

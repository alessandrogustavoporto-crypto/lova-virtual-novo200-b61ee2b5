import { createClient } from '@supabase/supabase-js';
const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);

// 1) Remover o produto "Venc 30/07/2026" (regra: não inserir vencendo)
const vencUrl = 'https://www.dentalcremer.com.br/venc-30-07-2026-kit-silicone-de-adicao-futura-ad-dfl-156859.html';
const { data: venc } = await sb.from('products').select('id,name').eq('dentalcremer_url', vencUrl).maybeSingle();
if (venc) {
  await sb.from('product_variations').delete().eq('product_id', venc.id);
  await sb.from('products').delete().eq('id', venc.id);
  console.log('Removido vencendo:', venc.name);
}

// 2) Inserir Clareador Total Blanc Home C (3 variações C22 1 Ser, C22 6 Ser, C16 1 Pac)
const url = 'https://www.dentalcremer.com.br/clareador-total-blanc-home-c-nova-dfl-dc10403.html';
const { data: exists } = await sb.from('products').select('id').eq('dentalcremer_url', url).maybeSingle();
if (exists) { console.log('Já existe'); process.exit(0); }

const { data: prod, error: e1 } = await sb.from('products').insert({
  name: 'Clareador Total Blanc Home C - DFL',
  description: 'Clareador caseiro com peróxido de carbamida. Escolha a concentração e o tamanho do kit.',
  brand: 'DFL',
  category: 'sem-categoria',
  price: 18.33,
  has_variations: true,
  in_stock: true,
  visible: true,
  anvisa_code: null,
  dentalcremer_url: url,
  images: ['/placeholder.svg'],
}).select().single();
if (e1) { console.error(e1); process.exit(1); }
console.log('Inserido produto:', prod.id);

const variations = [
  { product_id: prod.id, name: 'C22 - 1 Seringa', price: 18.33, in_stock: true, display_order: 0 },
  { product_id: prod.id, name: 'C22 - 6 Seringas', price: 95.93, in_stock: true, display_order: 1 },
  { product_id: prod.id, name: 'C16 - Kit para 1 paciente', price: 71.68, in_stock: true, display_order: 2 },
];
const { error: e2 } = await sb.from('product_variations').insert(variations);
if (e2) { console.error(e2); process.exit(1); }
console.log('Variações inseridas:', variations.length);

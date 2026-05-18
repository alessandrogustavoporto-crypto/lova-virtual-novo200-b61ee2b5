import { createClient } from '@supabase/supabase-js';
const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);
const ID = '16630a5d-9da2-4090-a055-2f8636717d73';

const description = `Clareador caseiro Total Blanc Home C22 - DFL com peróxido de carbamida a 22%.

Indicado para clareamento dental caseiro, aplicado com moldeira personalizada.

Opções disponíveis:
• Kit com 1 seringa de 3g: acompanha ponteira aplicadora e manual do paciente.
• Kit com 6 seringas de 3g: acompanha placas para moldeiras, porta moldeira, ponteiras e manual do paciente.

Composição: peróxido de carbamida 22%, com agentes dessensibilizantes.
Registro ANVISA: 80141430182.`;

const subtitle = 'Peróxido de carbamida 22%. Escolha o tamanho do kit.';

const images = [
  'https://cdn.dentalcremer.com.br/produtos/550/clareador-total-blanc-home-c22-1-seringa-dfl-hsb.jpg',
  'https://cdn.dentalcremer.com.br/produtos/550/clareador-total-blanc-home-c22-6-seringas-dfl-hsb.jpg',
];

const { error: e1 } = await sb.from('products').update({
  name: 'Clareador Total Blanc Home C22 - DFL',
  description,
  subtitle,
  anvisa_code: '80141430182',
  category: 'dentistica_estetica',
  brand: 'DFL',
  images,
  has_variations: true,
  in_stock: true,
  visible: true,
  price: 18.33,
  promo_price: null,
  dentalcremer_url: 'https://www.dentalcremer.com.br/clareador-total-blanc-home-c22-1-seringa-dfl-156418.html',
}).eq('id', ID);
if (e1) { console.error('product update', e1); process.exit(1); }
console.log('product updated');

// Ensure variations are correct (keep existing 2, verify pricing)
const { data: existing } = await sb.from('product_variations').select('*').eq('product_id', ID).order('display_order');
console.log('existing variations:', existing.map(v=>v.name));

// Update prices to current site (oldPrice -> price, PIX discount -> promo)
const updates = [
  { name: 'C22 - 1 Seringa', price: 18.90, promo_price: 18.33, sku: '156418' },
  { name: 'C22 - 6 Seringas', price: 98.90, promo_price: 95.93, sku: '156417' },
];
for (const u of updates) {
  const cur = existing.find(v => v.sku === u.sku);
  if (cur) {
    const { error } = await sb.from('product_variations').update(u).eq('id', cur.id);
    if (error) console.error(u.name, error); else console.log('updated', u.name);
  }
}
console.log('DONE');

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const results = JSON.parse(fs.readFileSync('.lovable-tmp/agulha_results.json','utf8'));
const toDelete = results.filter(r => !/^agulha gengival/i.test(r.name)).map(r => r.url);
console.log('Delete URLs:', toDelete.length);
let del = 0;
for (const url of toDelete) {
  const { data: p } = await sb.from('products').select('id').eq('dentalcremer_url', url).maybeSingle();
  if (!p) continue;
  await sb.from('product_variations').delete().eq('product_id', p.id);
  const { error } = await sb.from('products').delete().eq('id', p.id);
  if (error) console.error(error.message); else del++;
}
console.log('Deletados:', del);

// list remaining agulha gengival
const { data: kept } = await sb.from('products').select('name,brand,dentalcremer_url').ilike('name', 'Agulha Gengival%').order('name');
console.log('\nMantidos (Agulha Gengival):', kept?.length);
kept?.forEach(k => console.log(' -', k.name, '|', k.brand));

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);

const buf = fs.readFileSync('/tmp/anestesico_dm.png');
const path = `anestesico-dental-muller-${Date.now()}.png`;
const { error: upErr } = await sb.storage.from('banners').upload(path, buf, { contentType: 'image/png', upsert: true });
if (upErr) { console.error('upload:', upErr); process.exit(1); }
const { data: pub } = sb.storage.from('banners').getPublicUrl(path);
const url = pub.publicUrl;
console.log('URL:', url);

const { data: prods, error } = await sb.from('products').select('id,name').ilike('name', '%Anestésico%');
if (error) { console.error(error); process.exit(1); }
console.log('Atualizando', prods.length, 'produtos');
for (const p of prods) {
  const { error: e } = await sb.from('products').update({ images: [url] }).eq('id', p.id);
  if (e) console.error(p.name, e);
  else console.log('OK:', p.name);
}

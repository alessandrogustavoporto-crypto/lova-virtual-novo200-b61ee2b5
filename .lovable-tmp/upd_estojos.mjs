import { createClient } from '@supabase/supabase-js';
const url = 'https://twmgmucyokzjufeuqcux.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM';
const s = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await s.from('products').select('id,name,category').or('name.ilike.estojo%,name.ilike.bandeja%');
if (error) { console.error(error); process.exit(1); }
const toUpd = data.filter(p => p.category !== 'instrumental');
console.log('Total match:', data.length, '| A atualizar:', toUpd.length);
const ids = toUpd.map(p => p.id);
if (ids.length) {
  const { error: e2, data: d2 } = await s.from('products').update({ category: 'instrumental' }).in('id', ids).select('id,name,category');
  if (e2) { console.error(e2); process.exit(1); }
  console.log('Atualizados:', d2.length);
  console.log(d2.map(p => p.name).join('\n'));
}

import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const payload = {
  name: 'TEST Microcânula Verve',
  description: 'test',
  price: 10,
  category: 'sem_categoria',
  brand: 'VERVE MEDTECH',
  in_stock: true,
  images: ['/placeholder.svg'],
  dentalcremer_url: 'https://www.dentalcremer.com.br/microcanula-com-agulha-auxiliar-verve-medtech-dc39637.html',
  visible: true,
};
const { data, error } = await sb.from('products').insert(payload).select('id').single();
console.log({data, error});
if (data) await sb.from('products').delete().eq('id', data.id);

import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const terms = ['Septoject','Prilonest','Porta Luvas','Sobre Luva','Dispenser','Polietileno'];
for (const t of terms) {
  const { data, error } = await sb.from('products').select('id,name,brand,dentalcremer_url,price,promo_price,visible').ilike('name', `%${t}%`).limit(10);
  console.log('\nTERM', t, error?.message || '');
  console.log(JSON.stringify(data, null, 2));
}

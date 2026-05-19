import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const names = ['Agulha Gengival Septoject XL - Septodont','Anestésico Prilonest 3% - DFL','Porta Luvas Acrílico - Archneer','Porta Luvas Acrílico - Ortoguaru','Sobre Luva de Plástico Vital Protection - Boma','Dispenser de Luvas Multiuso - Nova OGP','Sobre Luva de Polietileno - Volk'];
for (const n of names) {
  const { data } = await sb.from('products').select('name,brand,dentalcremer_url').eq('name',n).maybeSingle();
  console.log(JSON.stringify(data));
}

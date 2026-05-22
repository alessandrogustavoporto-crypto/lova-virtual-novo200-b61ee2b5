import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
const names = ['Cureta Longa','Safemax','Bloco Cad','Broca Roto T3','Broca Roto T1','Power Bleaching','Multi-Cure','Pistola Sistema Speed','Bio C Repair','MTA Fillapex','Bio-C Repair','Pino de Fibra de Vidro Exacto','Bio-C Sealer','Lima Reciprocante R-Move','Nexis R-Move','MTA Repair HP','Aplicador MTA','SSPlus','Liplys','Fixador','Ketac','Maxxion R Radiopaco A3'];
const all = [];
for(const n of names){
  const {data}=await sb.from('products').select('id,name,price,has_variations,dentalcremer_url').ilike('name',`%${n}%`);
  for(const d of data||[]) if(d.dentalcremer_url) all.push(d);
}
const seen=new Set();const u=all.filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;});
console.log(JSON.stringify(u,null,2));

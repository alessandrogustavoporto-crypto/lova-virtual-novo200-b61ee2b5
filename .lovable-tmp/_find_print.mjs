import { createClient } from '@supabase/supabase-js';
const sb = createClient('https://twmgmucyokzjufeuqcux.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM');
// (name keyword, my-price)
const rows = [
  ['Cureta Longa N%4%Golgran',18.9],
  ['Luva%Procedimento Látex Sem Pó%Safemax',29.99],
  ['Danificado%Bloco Cad/Cam Fiber',121.5],
  ['Broca Roto T3 0,6%',106.63],
  ['Broca Roto T1 2,5%',106.63],
  ['Kit Clareador Power Bleaching Office 37%%BM4%',27.99],
  ['%Multi-Cure%Líquido%',595.48],
  ['Kit 1 Pistola Sistema Speed%',136.45],
  ['%Bio C Repair 0,15g 05 Monodoses%',127.45],
  ['Cimento Endodôntico MTA Fillapex - Angelus',146],
  ['Cimento Endodôntico Bio-C Repair - Angelus',141],
  ['Pino de Fibra de Vidro Exacto%',135.5],
  ['%Bio-C Sealer%',125],
  ['Lima Reciprocante R-Move%',105],
  ['Kit Lima Reciprocante Nexis%',105],
  ['Cimento Reparador MTA Repair HP%',100.5],
  ['Aplicador MTA%Angelus',140],
  ['Luva%Procedimento Látex com Pó%SSPlus',28.99],
  ['Protetor Labial Liplys%',14.54],
  ['Fixador - Lysanda%',19.9],
  ['%Ketac%Cem Easymix%',523.79],
  ['Kit Ionômero%Maxxion R Radiopaco A3%',77.59],
];
const targets = [87.9,129.99,485.99,319.9,319.9,70.9,1224.9,272.9,254.9,291.99,281.99,270.99,249.99,209.99,209.99,200.99,273.99,37.9,18.9,24.9,644.99,91.9];
const found = [];
for(let i=0;i<rows.length;i++){
  const [kw,mp]=rows[i];
  const {data}=await sb.from('products').select('id,name,price,has_variations,dentalcremer_url').ilike('name',`%${kw}%`).gte('price',mp-0.01).lte('price',mp+0.01);
  if(!data||!data.length){console.log('MISS',kw,mp);continue;}
  if(data.length>1){console.log('MULTI',kw,mp,data.map(d=>d.name));}
  for(const d of data){found.push({...d,target:targets[i]});}
}
console.log('---');
console.log(JSON.stringify(found,null,2));
import {writeFileSync} from 'fs';
writeFileSync('.lovable-tmp/_print_targets.json',JSON.stringify(found,null,2));

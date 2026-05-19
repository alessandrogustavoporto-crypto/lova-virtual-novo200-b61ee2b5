import { createClient } from "@supabase/supabase-js";
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const names = ['Porta Luvas Acrílico - Archneer','Porta Luvas Acrílico - Ortoguaru','Sobre Luva de Plástico Vital Protection - Boma','Dispenser de Luvas Multiuso - Nova OGP','Sobre Luva de Polietileno - Volk','Anestésico Prilonest 3% - DFL','Agulha Gengival Septoject XL - Septodont'];
const { data } = await sb.from('products').select('id,name,brand,dentalcremer_url').in('name', names);
console.log(JSON.stringify(data, null, 2));

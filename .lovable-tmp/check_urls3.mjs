import { createClient } from "@supabase/supabase-js";
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const terms = ['Archneer','Ortoguaru','Vital Protection','Multiuso','Polietileno','Prilonest','Septoject'];
for (const t of terms) {
  const { data } = await sb.from('products').select('id,name,brand,dentalcremer_url,visible').ilike('name', `%${t}%`);
  console.log(t, JSON.stringify(data));
}

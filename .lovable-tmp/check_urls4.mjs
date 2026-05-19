import { createClient } from "@supabase/supabase-js";
console.log('URL', process.env.VITE_SUPABASE_URL);
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { data, count, error } = await sb.from('products').select('id,name,brand,dentalcremer_url', { count: 'exact' }).limit(5);
console.log('count', count, 'err', error);
console.log(data);

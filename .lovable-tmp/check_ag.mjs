import fs from 'fs';
const results = JSON.parse(fs.readFileSync('.lovable-tmp/agulha_results.json','utf8'));
const yes = results.filter(r => /agulha gengival/i.test(r.name));
const no = results.filter(r => !/agulha gengival/i.test(r.name));
console.log('Total:', results.length, 'agulha gengival:', yes.length, 'outros:', no.length);
console.log('--- OUTROS ---');
no.forEach(r => console.log(' -', r.name, '|', r.url));

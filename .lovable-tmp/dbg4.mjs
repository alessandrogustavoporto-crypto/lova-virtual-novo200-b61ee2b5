import { execFile } from 'child_process';
import { promisify } from 'util';
const execFileP = promisify(execFile);
async function fetchHtml(url){const{stdout}=await execFileP('curl',['-sL','--max-time','30','-A','Mozilla/5.0 Chrome/120',url],{maxBuffer:60*1024*1024});return stdout;}
const html=await fetchHtml('https://www.dentalcremer.com.br/resina-z100tm-3m-solventum-dc10933.html');
const re=/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
let m;while((m=re.exec(html))){try{const j=JSON.parse(m[1].trim());if(j['@type']==='ProductGroup'){console.log('hasVariant keys:',Object.keys(j.hasVariant).slice(0,5));console.log('sample:',JSON.stringify(j.hasVariant).slice(0,800));}}catch{}}

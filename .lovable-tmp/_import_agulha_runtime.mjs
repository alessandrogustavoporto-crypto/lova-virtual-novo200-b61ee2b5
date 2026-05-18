import { createClient } from '@supabase/supabase-js';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
const execFileP = promisify(execFile);

const sb = createClient(
  'https://twmgmucyokzjufeuqcux.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3bWdtdWN5b2t6anVmZXVxY3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4OTQyNDEsImV4cCI6MjA5MjQ3MDI0MX0.yydQevAyuSODBgpwQ7TB0YCw0womsFDiGJPLMqTdKYM'
);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const BRAND = 'DFL';

function decode(s){return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(parseInt(d,10)));}

async function fetchHtml(url){
  const { stdout } = await execFileP('curl',['-sL','--max-time','30','-A',UA,url],{ maxBuffer:60*1024*1024 });
  return stdout;
}

async function collectUrls(){ return ["https://www.dentalcremer.com.br/agulha-gengival-unoject-dfl-dc26547.html","https://www.dentalcremer.com.br/agulha-gengival-injex-dc10072.html","https://www.dentalcremer.com.br/agulha-gengival-procare-dc19714.html","https://www.dentalcremer.com.br/agulha-gengival-septoject-xl-septodont-dc16406.html","https://www.dentalcremer.com.br/agulha-gengival-allprime-dc25611.html","https://www.dentalcremer.com.br/agulha-gengival-27g-35mm-longa-terumo-133465.html","https://www.dentalcremer.com.br/agulha-gengival-dencojet-dfl-dc30516.html","https://www.dentalcremer.com.br/agulha-gengival-unoject-30g-curta-dfl-156419.html","https://www.dentalcremer.com.br/agulha-gengival-estetica-verve-medtech-dc39638.html","https://www.dentalcremer.com.br/agulha-gengival-30g-21mm-curta-terumo-133466.html","https://www.dentalcremer.com.br/microcanula-com-agulha-auxiliar-verve-medtech-dc39637.html","https://www.dentalcremer.com.br/ponta-de-aplicac-o-sistema-speed-angelus-dc30609.html","https://www.dentalcremer.com.br/barreira-gengival-potenza-blocco-phs-dc25229.html","https://www.dentalcremer.com.br/barreira-gengival-maxdam-maquira-dc10257.html","https://www.dentalcremer.com.br/agulha-para-sutura-procare-dc19097.html","https://www.dentalcremer.com.br/barreira-gengival-top-dam-fgm-dc10259.html","https://www.dentalcremer.com.br/barreira-gengival-potenza-blocco-phs-dc25228.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-modificado-para-ortodontia-quinelato-dc27202.html","https://www.dentalcremer.com.br/microcanula-com-agulha-rennova-dc29397.html","https://www.dentalcremer.com.br/barreira-gengival-biodam-biodinamica-dc25901.html","https://www.dentalcremer.com.br/cortante-de-black-duplo-recortador-de-margem-gengival-quinelato-dc11479.html","https://www.dentalcremer.com.br/barreira-gengival-gengi-dam-villevie-538014.html","https://www.dentalcremer.com.br/ponta-diamantada-curetagem-gengival-fg-mdt-dc29582.html","https://www.dentalcremer.com.br/pigmento-mastercolor-gengival-wilcos-dc39466.html","https://www.dentalcremer.com.br/barreira-gengival-protectdam-allplan-dc18488.html","https://www.dentalcremer.com.br/agulha-de-irrigac-o-esteril-injex-dc11126.html","https://www.dentalcremer.com.br/barreira-gengival-fotopolimerizavel-1-seringa-orbi-143023.html","https://www.dentalcremer.com.br/seringa-ultra-fine-com-agulha-bd-803976.html","https://www.dentalcremer.com.br/seringa-ultra-fine-com-agulha-bd-804003.html","https://www.dentalcremer.com.br/seringa-ultra-fine-com-agulha-bd-804027.html","https://www.dentalcremer.com.br/seringa-descartavel-luer-lock-20ml-com-agulha-25x7-22g-injex.html","https://www.dentalcremer.com.br/cortante-de-black-duplo-recortador-de-margem-gengival-millennium-golgran-dc24135.html","https://www.dentalcremer.com.br/agulha-de-irrigac-o-injex-dc11127.html","https://www.dentalcremer.com.br/seringa-para-aplicac-o-de-toxina-botulinica-com-agulha-injex.html","https://www.dentalcremer.com.br/barreira-gengival-kdam-k-dent-dc30255.html","https://www.dentalcremer.com.br/agulha-5-pontas-linear-rosca-mag-estetica.html","https://www.dentalcremer.com.br/seringa-ultra-fine-com-agulha-50ui-bd-803983.html","https://www.dentalcremer.com.br/agulha-vacutainer-multipla-bd-dc29917.html","https://www.dentalcremer.com.br/ceramica-duceram-kiss-dentina-gengival-2-dentsply-sirona-654462.html","https://www.dentalcremer.com.br/cortante-de-black-duplo-recortador-de-margem-gengival-fava-dc24355.html","https://www.dentalcremer.com.br/seringa-para-aplicac-o-de-toxina-botulinica-com-agulha-descarpack.html","https://www.dentalcremer.com.br/agulha-solidor.html","https://www.dentalcremer.com.br/barreira-gengival-vigodent-134304.html","https://www.dentalcremer.com.br/agulha-injex.html","https://www.dentalcremer.com.br/microcanula-com-agulha-rennova-119753.html","https://www.dentalcremer.com.br/agulha-precision-glide-bd.html","https://www.dentalcremer.com.br/agulha-hipodermica-injex-818659.html","https://www.dentalcremer.com.br/barreira-gengival-lysdam-lysanda-965254.html","https://www.dentalcremer.com.br/barreira-gengival-2g-indusbello-124737.html","https://www.dentalcremer.com.br/agulha-endo-eze-tips-ultradent.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-ice-102116.html","https://www.dentalcremer.com.br/porta-agulha-castroviejo-simples-golgran-540543.html","https://www.dentalcremer.com.br/broca-carbide-multilaminada-12-laminas-fg-allprime-dc27155.html","https://www.dentalcremer.com.br/microcanula-com-agulha-auxiliar-uniqmed-dc38672.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-16cm-ice-146006.html","https://www.dentalcremer.com.br/barreira-gengival-gingi-dam-villevie-538007.html","https://www.dentalcremer.com.br/barreira-gengival-opaldam-green-ultradent-114308.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-14cm-millennium-562644.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-orto-quinelato-558999.html","https://www.dentalcremer.com.br/agulha-1-ponta-xlt-rosca-dermomag-dc25708.html","https://www.dentalcremer.com.br/afastador-de-tecido-gengival-ice-149387.html","https://www.dentalcremer.com.br/porta-agulha-orto-mathieu-millennium-golgran-560923.html","https://www.dentalcremer.com.br/ponteira-ponta-agulha-perfect-clean-microdont-dc30084.html","https://www.dentalcremer.com.br/agulha-descartavel-para-irrigac-o-30g-dentsply-sirona-142571.html","https://www.dentalcremer.com.br/agulha-de-lebel-mesoderm-4mm-32g-alur-medical-126559.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-bd-483222.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-bd-483239.html","https://www.dentalcremer.com.br/barreira-gengival-opaldam-green-3g-ultradent-156082.html","https://www.dentalcremer.com.br/barreira-gengival-fotopolimerizavel-af-do-brasil-143842.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-para-ligadura-elastica-quinelato-559040.html","https://www.dentalcremer.com.br/barreira-gengival-minidam-dmg-712155.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-bd-239195.html","https://www.dentalcremer.com.br/agulha-de-lebel-mesoderm-4mm-30g-alur-medical-126558.html","https://www.dentalcremer.com.br/seringa-descartavel-plastipak-luer-lock-3ml-com-agulha-bd-142905.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-bd-483246.html","https://www.dentalcremer.com.br/micro-agulha-trifacetada-para-intradermoterapia-34g-x-4mm-verve-medtech-155946.html","https://www.dentalcremer.com.br/microcanula-com-agulha-auxiliar-uniqmed-dc38673.html","https://www.dentalcremer.com.br/agulha-descartavel-hipodermica-labor-import-dc29911.html","https://www.dentalcremer.com.br/barreira-gengival-total-blanc-dfl-117678.html","https://www.dentalcremer.com.br/kit-pigmento-mastercolor-gengival-wilcos-154005.html","https://www.dentalcremer.com.br/seringa-descartavel-plastipak-luer-lock-10ml-com-agulha-bd-142904.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-golgran-324372.html","https://www.dentalcremer.com.br/barreira-gengival-superdam-azul-2g-easy-153428.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-golgran-508352.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-injex-949308.html","https://www.dentalcremer.com.br/porta-agulha-castroviejo-com-widea-ice-767889.html","https://www.dentalcremer.com.br/porta-agulha-castroviejo-com-widea-quinelato-477276.html","https://www.dentalcremer.com.br/seringa-cristaline-sem-agulha-alur-medical-126569.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-14-cm-quinelato-126322.html","https://www.dentalcremer.com.br/porta-agulha-orto-mathieu-14-cm-orthometric-100814.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-bd-804034.html","https://www.dentalcremer.com.br/porta-agulha-castroviejo-simples-golgran-508376.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-golgran-324389.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-wilcos-101637.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-bd-965339.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-quinelato-477290.html","https://www.dentalcremer.com.br/adaptador-de-agulha-vacutainer-bd-124426.html","https://www.dentalcremer.com.br/agulha-para-acupuntura-0-25x50mm-uniqmed-145378.html","https://www.dentalcremer.com.br/fio-cirurgico-de-nylon-preto-4-0-sem-agulha-1-5cm-bioline-fios-129072.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-mini-11-5cm-orthometric.html","https://www.dentalcremer.com.br/porta-agulha-mathiew-n-0301-zatty-132482.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-com-widea-quinelato-477283.html","https://www.dentalcremer.com.br/agulha-hipodermica-injex-818697.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-com-widea-ice-767902.html","https://www.dentalcremer.com.br/porta-agulha-derf-com-widea-16cm-quinelato-119224.html","https://www.dentalcremer.com.br/porta-agulha-mayo-hegar-especial-com-widea-millennium-739442.html","https://www.dentalcremer.com.br/agulha-bd-precision.html","https://www.dentalcremer.com.br/agulha-para-irrigac-o-saida-lateral-mk-life-125019.html","https://www.dentalcremer.com.br/seringa-de-insulina-1ml-bico-slip-com-agulha-injex-107667.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-ice-767896.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-fava-772388.html","https://www.dentalcremer.com.br/agulha-precision-glide-bd-142902.html","https://www.dentalcremer.com.br/seringa-descartavel-luer-lock-5ml-sem-agulha-injex-141003.html","https://www.dentalcremer.com.br/porta-agulha-crile-wood-com-widea-15cm-quinelato-119223.html","https://www.dentalcremer.com.br/barreira-gengival-fotopolimerizavel-microdam-azul-2g-microdont-133447.html","https://www.dentalcremer.com.br/seringa-hipodermica-com-agulha-descarpack-107068.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-orto-quinelato-559026.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-030-zatty-557541.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-ultradent-114782.html","https://www.dentalcremer.com.br/seringa-hipodermica-com-agulha-injex-119035.html","https://www.dentalcremer.com.br/agulha-para-acupuntura-0-25x50mm-uniqmed-145377.html","https://www.dentalcremer.com.br/porta-agulha-mathiew-14cm-com-furo-n-030f-zatty-132491.html","https://www.dentalcremer.com.br/agulhas-hipodermicas-uniqmed-dc38671.html","https://www.dentalcremer.com.br/pasta-adstringente-de-afastamento-gengival-3m-solventum-591095.html","https://www.dentalcremer.com.br/broca-multilaminada-12-laminas-agulha-fg-prima-dental-by-angelus-710618.html","https://www.dentalcremer.com.br/broca-multilaminada-30-laminas-agulha-fg-prima-dental-by-angelus-710779.html","https://www.dentalcremer.com.br/micro-agulha-trifacetada-para-intradermoterapia-32g-x-4mm-verve-medtech-155944.html","https://www.dentalcremer.com.br/seringa-descartavel-luer-lock-20ml-bico-central-sem-agulha-injex-141002.html","https://www.dentalcremer.com.br/fio-de-sutura-nylon-shalon-dc19711.html","https://www.dentalcremer.com.br/broca-carbide-razor-multilaminada-30-laminas-agulha-fg-19mm-n-9903-american-burrs-147309.html","https://www.dentalcremer.com.br/fio-cirurgico-de-nylon-preto-0-1-sem-agulha-1-5cm-bioline-fios-129048.html","https://www.dentalcremer.com.br/pasta-adstringente-de-afastamento-e-secagem-do-sulco-gengival-voco-133060.html","https://www.dentalcremer.com.br/pasta-adstringente-de-afastamento-e-secagem-do-sulco-gengival-voco-133061.html","https://www.dentalcremer.com.br/seringa-ultra-fine-com-agulha-bd-804010.html","https://www.dentalcremer.com.br/porta-agulha-mathieu-para-ligadura-elastica-quinelato-559019.html","https://www.dentalcremer.com.br/agulha-para-irrigac-o-ponta-cega-mk-life-125018.html","https://www.dentalcremer.com.br/agulha-descartavel-hipodermica-40-x-1-20mm-descarpack-139797-1.html","https://www.dentalcremer.com.br/seringa-descartavel-luer-lock-10ml-sem-agulha-injex-141001.html","https://www.dentalcremer.com.br/agulha-7-pontas-easy-balance-linear-mag-estetica-105220.html","https://www.dentalcremer.com.br/fio-cirurgico-de-nylon-preto-0-0-sem-agulha-1-5cm-bioline-fios-129047.html","https://www.dentalcremer.com.br/agulhas-hipodermicas-13mm-x-0-45mm-uniqmed-145379.html","https://www.dentalcremer.com.br/seringa-hipodermica-sem-agulha-procare-793284.html","https://www.dentalcremer.com.br/porta-agulha-castroviejo-especial-com-widea-golgran-508369.html","https://www.dentalcremer.com.br/porta-agulha-castroviejo-especial-com-widea-golgran-119145.html","https://www.dentalcremer.com.br/seringa-descartavel-plastipak-luer-lock-5ml-com-agulha-bd-142903.html","https://www.dentalcremer.com.br/micro-agulha-trifacetada-para-intradermoterapia-30g-x-4mm-verve-medtech-155943.html","https://www.dentalcremer.com.br/prodeep-fios-volume-mono-agulhado-29-gauge-38mm-alur-medical-148520.html","https://www.dentalcremer.com.br/fio-de-sutura-nylon-shalon-dc10115.html","https://www.dentalcremer.com.br/agulhas-hipodermicas-40mm-x-1-2mm-uniqmed-145386.html","https://www.dentalcremer.com.br/prodeep-fios-volume-mono-agulhado-27-gauge-60mm-alur-medical-148519.html","https://www.dentalcremer.com.br/fio-de-sutura-agulhado-polipropileno-1-0-35mm-1-2-procare-139232.html","https://www.dentalcremer.com.br/fio-de-sutura-agulhado-polipropileno-2-0-35mm-1-2-procare-139231.html","https://www.dentalcremer.com.br/broca-multilaminada-cilindrica-ponta-reta-fg-19mm-30-laminas-allprime-dc29496.html","https://www.dentalcremer.com.br/fio-de-sutura-seda-preta-trancada-shalon-dc10120.html","https://www.dentalcremer.com.br/fio-retrator-retractor-maquira-dc10568.html","https://www.dentalcremer.com.br/fio-de-sutura-nylon-shalon-dc25260.html","https://www.dentalcremer.com.br/fio-de-sutura-nylon-allprime-dc38953.html","https://www.dentalcremer.com.br/broca-tungstenio-minicut-pm-american-burrs-dc27378.html","https://www.dentalcremer.com.br/fio-de-sutura-mononylon-ethicon-dc10111.html","https://www.dentalcremer.com.br/fio-de-sutura-seda-preta-trancada-ethicon-dc10122.html","https://www.dentalcremer.com.br/fio-de-sutura-absorvivel-vicryl-ethicon-dc10125.html","https://www.dentalcremer.com.br/fio-de-sutura-seda-preta-best-care-dc25458.html","https://www.dentalcremer.com.br/fio-de-sutura-de-seda-preta-procare-dc19099.html","https://www.dentalcremer.com.br/broca-tungstenio-maxicut-pm-american-burrs-dc12588.html","https://www.dentalcremer.com.br/fio-de-sutura-absorvivel-vicryl-6-0-ethicon-126245.html","https://www.dentalcremer.com.br/clareador-pola-office-plus-1-seringa-2-8ml-barreira-gengival-1-seringa-1g-sdi-143663.html","https://www.dentalcremer.com.br/fio-de-sutura-absorvivel-poliglactina-910-shalon-dc19022.html","https://www.dentalcremer.com.br/fio-de-sutura-nylon-preto-best-care-dc25457.html","https://www.dentalcremer.com.br/fio-de-sutura-nylon-preto-best-care-972757.html","https://www.dentalcremer.com.br/fio-de-sutura-de-nylon-preto-procare-dc19098.html","https://www.dentalcremer.com.br/fio-de-sutura-seda-preta-best-care-dc25459.html","https://www.dentalcremer.com.br/kit-de-irrigac-o-ice.html","https://www.dentalcremer.com.br/microcanula-50mm-25g-uniqmed-124993.html","https://www.dentalcremer.com.br/adaptador-para-micro-agulha-ajustavel-32g-x-0-7mm-verve-medtech-155947.html","https://www.dentalcremer.com.br/rolo-para-microagulhamento-smart-derma-roller-smart-gr-dc27153.html","https://www.dentalcremer.com.br/alta-rotacao-z20t-schuster-153250.html","https://www.dentalcremer.com.br/adaptador-para-micro-agulha-ajustavel-34g-x-0-7mm-verve-medtech-155948.html","https://www.dentalcremer.com.br/contra-angulo-cm5-led-schuster-153135.html","https://www.dentalcremer.com.br/alta-rotacao-z46sl-led-titanium-schuster-153252.html","https://www.dentalcremer.com.br/cartucho-smart-k-01-smart-gr.html","https://www.dentalcremer.com.br/contra-angulo-cd1c-led-1-1-pb-schuster-149320.html","https://www.dentalcremer.com.br/cortante-de-black-duplo-machado-duflex-ss-white-dc24136.html","https://www.dentalcremer.com.br/kit-1-pistola-sistema-speed-autoclavavel-30-pontas-sortidas-angelus-133265.html","https://www.dentalcremer.com.br/cartucho-smart-k-36-smart-gr.html","https://www.dentalcremer.com.br/caneta-eletrica-para-microagulhamento-derma-pen-smart-gr.html","https://www.dentalcremer.com.br/contra-angulo-cd1-led-1-1-pb-schuster-149322.html","https://www.dentalcremer.com.br/acido-hialuronico-fill-rennova.html","https://www.dentalcremer.com.br/fio-retrator-retraflex-biodinamica-dc10569.html","https://www.dentalcremer.com.br/alta-rotacao-z48sl-ringled-schuster-153251.html","https://www.dentalcremer.com.br/alta-rotacao-z46tl-led-titanium-schuster-153253.html","https://www.dentalcremer.com.br/turbina-z10t-pb-schuster.html","https://www.dentalcremer.com.br/conjunto-de-aspirac-o-endodontico-indusbello.html"]; }

function categoryFromName(name){
  const n = name.toLowerCase();
  if (/(anest[eé]sic|agulha gengival|articaine|lidoca|mepi|alphacaine|benzotop)/.test(n)) return 'anestesicos';
  if (/(alginato|silicone (de )?condensa|moldagem|moldeer|godiva|hidrocol|alginat)/.test(n)) return 'nao_sei';
  if (/(resina|cimento|adesivo|verniz|fluor|fl[uú]or|clareador|condicionador|[áa]cido|composit|profilaxia|sealant|dentina|esmalte)/.test(n)) return 'dentistica_estetica';
  if (/(luva|m[áa]scara|touca|campo|barreira|esterili|prote[cç][aã]o)/.test(n)) return 'descartavel';
  if (/(broca|ponta diamantada|disco)/.test(n)) return 'broca';
  if (/(alicate|forceps|fórceps|bisturi|cirurg)/.test(n)) return 'cirurgia';
  if (/(bracket|ortod|elast[ií]stico ortod)/.test(n)) return 'ortodontia';
  return 'sem_categoria';
}

function extractSubtitle(html){
  const m = html.match(/class="product attribute overview"[\s\S]*?<h2[^>]*class="value"[^>]*>([\s\S]*?)<\/h2>/i);
  if(!m) return null;
  let t = decode(m[1].replace(/<[^>]+>/g,'')).trim();
  t = t.replace(/\s*Ref[\.\:°º\s][\s\S]*$/i,'').trim();
  t = t.replace(/[\s\-–—.,;:]+$/,'').trim();
  return t || null;
}

function extractMetaDesc(html){
  const m = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
  return m ? decode(m[1]).trim() : null;
}

function extractAnvisa(text){
  if (!text) return null;
  const m = text.match(/ANVISA[^0-9]*([0-9][0-9\.\-\/]{4,})/i);
  return m ? m[1].replace(/[^0-9]/g,'') : null;
}

function extractAllJsonLd(html){
  const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  const out = [];
  let m;
  while ((m = re.exec(html))){
    try { out.push(JSON.parse(m[1].trim())); } catch {}
  }
  return out;
}

function pickProductOrGroup(blocks){
  for (const b of blocks){
    if (b && (b['@type'] === 'ProductGroup' || b['@type'] === 'Product')) return b;
  }
  return null;
}

function extractImages(html, fallback){
  const set = new Set();
  if (fallback) {
    if (Array.isArray(fallback)) fallback.forEach(x => x && set.add(x));
    else set.add(fallback);
  }
  const re = /https:\/\/cdn\.dentalcremer\.com\.br\/produtos\/[0-9_\/a-z\-]+\.(?:jpg|jpeg|png|webp)/gi;
  let m; while((m = re.exec(html))) set.add(m[0]);
  return [...set].slice(0, 8);
}

function nearExpiry(text){
  if (!text) return false;
  const m = text.match(/[Vv]alidade[^0-9]{0,30}(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (!m) return false;
  const d = parseInt(m[1]), mo = parseInt(m[2])-1; let y = parseInt(m[3]);
  if (y < 100) y += 2000;
  const dt = new Date(y, mo, d).getTime();
  const days = (dt - Date.now())/(1000*60*60*24);
  return days < 90;
}

function offerOf(item){
  const o = item?.offers;
  if (!o) return null;
  return Array.isArray(o) ? o[0] : o;
}

function offerPrice(offer){
  if (!offer) return 0;
  let price = parseFloat(offer.price || '0');
  if (Array.isArray(offer.priceSpecification)){
    const inst = offer.priceSpecification.find(x => /Installment/i.test(x.priceComponentType||''));
    if (inst?.price) price = parseFloat(inst.price);
  }
  return price;
}

function variantLabel(v){
  const ignore = new Set(['@type','sku','name','url','image','isVariantOf','offers','description','gtin','mpn','brand']);
  const parts = [];
  for (const k of Object.keys(v)){
    if (ignore.has(k)) continue;
    const val = v[k];
    if (typeof val === 'string') parts.push(val);
  }
  return parts.join(' / ') || v.name || 'Variação';
}

async function processUrl(url){
  const html = await fetchHtml(url);
  const blocks = extractAllJsonLd(html);
  const ld = pickProductOrGroup(blocks);
  if (!ld) return { url, skip: 'no_ld' };

  const brand = ld.brand?.name || '';
  // brand filter removed

  const metaDesc = extractMetaDesc(html);
  if (nearExpiry(metaDesc)) return { url, skip: 'near_expiry' };

  const subtitle = extractSubtitle(html);
  const anvisa = extractAnvisa(metaDesc) || extractAnvisa(html);
  const name = (ld.name || '').trim();
  if (!name) return { url, skip: 'no_name' };

  if (ld['@type'] === 'ProductGroup'){
    const variants = Array.isArray(ld.hasVariant) ? ld.hasVariant : [];
    const inStock = variants.filter(v => {
      const o = offerOf(v);
      return (o?.availability || '').toLowerCase().includes('instock');
    });
    if (inStock.length === 0) return { url, skip: 'out_of_stock' };

    const firstOffer = offerOf(inStock[0]);
    const basePrice = offerPrice(firstOffer);
    if (!basePrice) return { url, skip: 'no_price' };

    const images = extractImages(html, ld.image || inStock.map(v=>v.image));

    return {
      url,
      type: 'group', name, brand,
      description: metaDesc || ld.description || name,
      subtitle,
      price: basePrice,
      images: images.length ? images : ['/placeholder.svg'],
      anvisa,
      category: categoryFromName(name),
      variations: inStock.map((v,i) => ({
        name: variantLabel(v),
        sku: v.sku || null,
        price: offerPrice(offerOf(v)) || basePrice,
        display_order: i,
        in_stock: true,
      })),
    };
  }

  const offer = offerOf(ld);
  const availability = (offer?.availability || '').toLowerCase();
  if (!availability.includes('instock')) return { url, skip: 'out_of_stock' };
  const price = offerPrice(offer);
  if (!price) return { url, skip: 'no_price' };
  const images = extractImages(html, ld.image);
  return {
    url, type: 'simple', name, brand,
    description: metaDesc || ld.description || name,
    subtitle, price,
    images: images.length ? images : ['/placeholder.svg'],
    anvisa,
    category: categoryFromName(name),
    sku: ld.sku || null,
  };
}

const urls = await collectUrls();
console.log(`URLs únicas: ${urls.length}`);

const existing = new Set();
for (let from=0;;from+=1000){
  const { data, error } = await sb.from('products').select('dentalcremer_url').not('dentalcremer_url','is',null).range(from, from+999);
  if (error || !data || !data.length) break;
  for (const r of data) existing.add(r.dentalcremer_url);
  if (data.length < 1000) break;
}
const todo = urls.filter(u => !existing.has(u));
console.log(`Já existem: ${urls.length - todo.length}. A processar: ${todo.length}`);

const results = [];
const skipped = [];
let cursor=0;
const CONC=6;
async function worker(){
  while (cursor < todo.length){
    const i = cursor++;
    try {
      const r = await processUrl(todo[i]);
      if (r.skip) skipped.push(r);
      else results.push(r);
      if ((i+1)%10===0) console.log(`[${i+1}/${todo.length}] ok=${results.length} skip=${skipped.length}`);
    } catch(e){ skipped.push({url:todo[i], skip:'error:'+String(e).slice(0,80)}); }
  }
}
await Promise.all(Array.from({length:CONC}, worker));

fs.writeFileSync('.lovable-tmp/agulha_results.json', JSON.stringify(results,null,2));
fs.writeFileSync('.lovable-tmp/agulha_skipped.json', JSON.stringify(skipped,null,2));
console.log(`Parse: ok=${results.length} skipped=${skipped.length}`);
console.log('Skip reasons:', skipped.reduce((a,s)=>{a[s.skip]=(a[s.skip]||0)+1;return a;},{}));

let ins=0, fail=0, vins=0;
for (const r of results){
  const payload = {
    name: r.name,
    description: r.description,
    subtitle: r.subtitle,
    price: r.price,
    category: r.category,
    brand: r.brand || 'Sem marca',
    anvisa_code: r.anvisa,
    images: r.images,
    in_stock: true,
    has_variations: r.type === 'group',
    dentalcremer_url: r.url,
    visible: true,
  };
  const { data, error } = await sb.from('products').insert(payload).select('id').single();
  if (error){ fail++; if(fail<=5) console.error(error.message, '|', r.name); continue; }
  ins++;
  if (r.type === 'group' && r.variations?.length){
    const rows = r.variations.map(v => ({ ...v, product_id: data.id }));
    const { error: ve } = await sb.from('product_variations').insert(rows);
    if (ve) console.error('var err:', ve.message, '|', r.name);
    else vins += rows.length;
  }
}
console.log(`Inseridos: ${ins} | variações: ${vins} | falhas: ${fail}`);

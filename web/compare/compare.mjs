import {compare,select,provinces} from './match.mjs';
import {facts,href,node} from '../view.mjs';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let property=params.get('property'),groups=[],limit=12;
function side(g,atlas){
 const box=node('section',''),rows=atlas?g.parcels:g.listings;
 const tag=node('p',atlas?'Federal Property Atlas':'Surplus Crown');
 tag.className='eyebrow';
 box.append(tag);
 if(!rows.length)box.append(node('p','No record with this province and number in this edition.'));
 for(const r of rows){
  box.append(node('h3',r.title),node('p',[r.address,r.place].filter(Boolean).join(' · ')));
  facts(box,atlas?[
   ['Parcel',r.parcel],['Custodian',r.owner],['Interest',r.status],['Use',r.kind],
   ['Land (ha)',r.land],['Buildings',r.buildings],['Floor area (m²)',r.floor],['Record modified',r.updated]
  ]:[
   ['Collection',r.kind],['Published status',r.status],['Custodian or publisher',r.owner],
   [r.priceLabel||'Price',r.price],['Status or price first observed',r.history?.at(-1)?.[0]]
  ]);
  const query=new URLSearchParams({region:atlas?g.region:'CA',id:r.id,q:g.property});
  href(box,atlas?'Open parcel '+r.id+' in the Atlas →':'Open '+r.title+' in Surplus Crown →',
       (atlas?'../':'/surplus-crown/')+'?'+query+'#detail');
 }
 return box;
}
function card(g){
 const article=node('article','');article.className='panel';
 article.append(node('h2',provinces[g.region]+' · Property '+g.property));
 const pair=node('div','');pair.className='sides';pair.append(side(g,true),side(g,false));
 article.append(pair);
 href(article,'Link to this comparison','?'+new URLSearchParams({region:g.region,property:g.property}));
 return article;
}
function render(reset){
 if(reset){property=null;limit=12}
 const filters={region:$('region').value,scope:$('scope').value,q:$('q').value,property};
 const rows=select(groups,filters);
 const qs=new URLSearchParams(Object.entries(filters).filter(([k,v])=>v&&v!=='both'));
 history.replaceState(null,'',qs.size?'?'+qs:'./');
 $('count').textContent=rows.length?(property?'Exact property lookup · '+({both:'In both tools',directory:'Atlas only',listing:'Surplus Crown only'}[rows[0].scope]):
  rows.length.toLocaleString('en-CA')+' matching '+(rows.length===1?'property':'properties')+' · showing '+Math.min(limit,rows.length)):
  'No matching property in these editions. Try another number or browse all shared properties.';
 $('results').replaceChildren(...rows.slice(0,limit).map(card));
 $('more').hidden=rows.length<=limit;
}
async function read(path){
 const response=await fetch(path,{cache:'no-cache',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Missing file');
 return response.json();
}
async function start(){
 const [atlas,surplus,bc,ns,records]=await Promise.all(['../data/status.json','/surplus-crown/data/status.json','../data/BC.json','../data/NS.json','/surplus-crown/data/CA.json'].map(read));
 if(atlas.count!==bc.length+ns.length||surplus.count!==records.length)throw Error('Incomplete edition');
 groups=compare([...bc,...ns],records);
 const shared=groups.filter(g=>g.scope==='both');
 const bank=shared.filter(g=>g.listings.some(r=>r.id.startsWith('bank-'))).length;
 const sale=shared.filter(g=>g.listings.some(r=>r.id.startsWith('sale-'))).length;
 $('edition').textContent='Atlas retrieved '+atlas.retrieved+' · Surplus Crown retrieved '+surplus.retrieved+'. Across both provinces, '+shared.length+' shared property numbers appear in the files ('+bank+' in housing records, '+sale+' in sale records).';
 for(const [region,name] of Object.entries(provinces)){
  const local=groups.filter(g=>g.region===region);
  const total=local.filter(g=>g.parcels.length).length;
  const matches=local.filter(g=>g.scope==='both').length;
  href($('totals'),name+' · '+matches+' of '+total.toLocaleString('en-CA')+' Atlas properties also appear in Surplus Crown →','?region='+region);
 }
 $('region').value=Object.hasOwn(provinces,params.get('region'))?params.get('region'):'';
 const exact=groups.find(g=>g.property===property&&(!$('region').value||g.region===$('region').value));
 $('scope').value=exact?.scope||(['directory','listing'].includes(params.get('scope'))?params.get('scope'):'both');
 $('q').value=property||params.get('q')||'';
 $('filters').onsubmit=e=>e.preventDefault();
 $('filters').oninput=()=>render(true);
 $('more').onclick=()=>{limit+=12;render(false)};
 $('filters').hidden=false;
 render(false);
}
start().catch(()=>{$('edition').textContent='Could not read both complete editions. Reload to retry, or open the two tools separately.'});

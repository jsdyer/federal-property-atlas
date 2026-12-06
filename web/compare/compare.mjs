import {compare,select,provinces} from './match.mjs?v=canada';
import {facts,href,node} from '../view.mjs';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const num=n=>n.toLocaleString('en-CA');
let property=params.get('property'),record=params.get('record'),groups=[],limit=12,coverage=[];
function side(g,atlas,rows){
 const box=node('section','');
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
  const query=new URLSearchParams({region:atlas?g.region:'CA',id:r.id});
  if(g.property)query.set('q',g.property);
  href(box,atlas?'Open parcel '+r.id+' in the Atlas →':'Open '+r.title+' in Surplus Crown →',
       (atlas?'../':'/surplus-crown/')+'?'+query+'#detail');
 }
 return box;
}
function card(g){
 const article=node('article','');article.className='panel';
 article.append(node('h2',provinces[g.region]+' · '+(g.property?'Property '+g.property:'Number unavailable')));
 const pair=node('div','');pair.className='sides';
 if(g.covered&&g.property){
  pair.append(side(g,true,g.parcels),side(g,false,g.listings));
 }else{
  const reasons=[];
  if(!g.covered)reasons.push('The Atlas has no parcel file for '+provinces[g.region]+'.');
  if(!g.property)reasons.push('This listing has no published property number, so it stands alone.');
  if(g.listings.length>1)reasons.push('These listings share a federal number and may describe different parts of the site.');
  article.append(node('p',reasons.join(' ')));
  for(const row of g.listings)pair.append(side(g,false,[row]));
  if(g.listings.length===1)pair.classList.add('single');
 }
 article.append(pair);
 const query={region:g.region,...(g.property?{property:g.property}:{record:g.record})};
 href(article,'Link to this comparison','?'+new URLSearchParams(query));
 return article;
}
function defaultScope(region){
 return region&&!coverage.includes(region)?'federal':'both';
}
function render(reset){
 if(reset){property=null;record=null;limit=12}
 const filters={region:$('region').value,scope:$('scope').value,q:$('q').value,property,record};
 const rows=select(groups,filters);
 const qs=new URLSearchParams(Object.entries(filters).filter(([,v])=>v));
 history.replaceState(null,'',qs.size?'?'+qs:'./');
 const region=filters.region;
 $('coverage').textContent=region&&!coverage.includes(region)
  ? 'Only federal listings are available here. Parcel details are outside this Atlas edition.'
  : 'Match parcels by province or territory and federal number. Choose All federal listings to include sites without numbers.';
 if(region&&coverage.includes(region))href($('coverage'),'Explore all '+provinces[region]+' parcels on the Atlas map →','../?region='+region);
 if(region&&groups.some(g=>g.region===region&&g.listings.length))href($('coverage'),'Explore '+provinces[region]+' on the Surplus Crown map →',
                '/surplus-crown/?'+new URLSearchParams({province:provinces[region]}));
 $('count').textContent=rows.length
  ? num(rows.length)+' matching '+(rows.length===1?'group':'groups')+' · showing '+num(Math.min(limit,rows.length))+
    ' · '+num(rows.reduce((n,g)=>n+g.listings.length,0))+' federal listing records'
  : 'No matching records in this selection. Try All federal listings or clear the search.';
 $('results').replaceChildren(...rows.slice(0,limit).map(card));
 $('more').hidden=rows.length<=limit;
}
async function read(path){
 const response=await fetch(path,{cache:'no-cache',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Missing file');
 return response.json();
}
async function start(){
 const [atlas,surplus,records]=await Promise.all(['../data/status.json','/surplus-crown/data/status.json','/surplus-crown/data/CA.json'].map(read));
 coverage=atlas.groups;
 if(!coverage.length||coverage.some(k=>!Object.hasOwn(provinces,k)))throw Error('Unsupported Atlas edition');
 const parcels=(await Promise.all(coverage.map(k=>read('../data/'+k+'.json')))).flat();
 if(atlas.count!==parcels.length||surplus.count!==records.length)throw Error('Incomplete edition');
 groups=compare(parcels,records,coverage);
 if(coverage.length<Object.keys(provinces).length)$('scope').add(new Option('Outside Atlas coverage','uncovered'));
 const shared=groups.filter(g=>g.scope==='both');
 const total=groups.reduce((n,g)=>n+g.listings.length,0);
 const places=Object.keys(provinces).filter(region=>groups.some(g=>g.region===region));
 $('edition').textContent=num(total)+' federal listing records, including retained history. The Atlas covers '+coverage.length+' provinces and territories. '+shared.length+' property numbers match Atlas parcels. Atlas retrieved '+atlas.retrieved+' · Surplus Crown retrieved '+surplus.retrieved+'.';
 for(const region of places){
  const local=groups.filter(g=>g.region===region);
  const count=local.reduce((n,g)=>n+g.listings.length,0);
  const matches=local.filter(g=>g.scope==='both').length;
  const label=provinces[region]+' · '+num(count)+(count===1?' listing':' listings');
  const note=coverage.includes(region)?num(matches)+' matched property numbers':'Listings only';
  $('region').add(new Option(provinces[region],region));
  const a=node('a','');a.href='?region='+region+'&scope='+(count?'federal':'directory');
  const parcelCount=local.reduce((n,g)=>n+g.parcels.length,0);
  a.append(node('strong',label),node('small',num(parcelCount)+' parcels · '+note));
  $('totals').append(a);
 }
 $('region').value=places.includes(params.get('region'))?params.get('region'):'';
 const exact=(property||record)&&select(groups,{region:$('region').value,property,record})[0];
 const requested=params.get('scope');
 $('scope').value=exact?.scope||([...$('scope').options].some(o=>o.value===requested)?requested:defaultScope($('region').value));
 $('q').value=property||params.get('q')||'';
 $('filters').onsubmit=e=>e.preventDefault();
 $('filters').oninput=e=>{
  if(e.target.id==='region'){
   const region=$('region').value;
   $('scope').value=!region?'both':groups.some(g=>g.region===region&&g.listings.length)?'federal':'directory';
   if(property||record)$('q').value='';
  }
  render(true);
 };
 $('more').onclick=()=>{limit+=12;render(false)};
 $('filters').hidden=false;
 render(false);
}
start().catch(()=>{$('edition').textContent='Could not read both complete editions. Reload to retry, or open the two tools separately.'});

import {folded} from '../model.mjs';

export const provinces={
 AB:'Alberta',BC:'British Columbia',MB:'Manitoba',NB:'New Brunswick',
 NL:'Newfoundland and Labrador',NT:'Northwest Territories',NS:'Nova Scotia',
 NU:'Nunavut',ON:'Ontario',PE:'Prince Edward Island',QC:'Quebec',
 SK:'Saskatchewan',YT:'Yukon'
};
const codes=new Map(Object.entries(provinces).map(([code,name])=>[folded(name),code]));

export function compare(parcels,listings,coverage=Object.keys(provinces)){
 const groups=new Map();
 function add(row,side){
  const region=codes.get(folded(row.province));
  if(!region)throw Error('Unrecognized province or territory');
  const property=String(row.property??'').trim();
  if(!property&&side==='parcels')throw Error('Missing parcel number');
  // A blank number never joins two listings, even at the same address.
  const record=property?'':row.id;
  const key=JSON.stringify([region,property,record]);
  if(!groups.has(key))groups.set(key,{region,property,record,covered:coverage.includes(region),parcels:[],listings:[]});
  groups.get(key)[side].push(row);
 }
 for(const row of parcels)add(row,'parcels');
 for(const row of listings)if(/^(bank|sale)-/.test(row.id))add(row,'listings');
 return [...groups.values()].map(g=>({
  ...g,scope:!g.property?'unnumbered':!g.covered?'uncovered':
   g.parcels.length?(g.listings.length?'both':'directory'):'listing',
  search:folded([...g.parcels,...g.listings].flatMap(r=>[r.province,r.property,r.title,r.place,r.address,r.owner,r.kind,r.status]).join(' '))
 })).sort((a,b)=>Number(!a.property)-Number(!b.property)||a.property.localeCompare(b.property)||a.region.localeCompare(b.region));
}

export function select(groups,{region,property,record,scope,q}){
 const terms=folded(q).split(/\s+/);
 return groups.filter(g=>{
  if(region&&region!==g.region)return false;
  if(property)return property===g.property;
  if(record)return record===g.record;
  const visible=scope==='federal'?g.listings.length:
   scope==='multiple'?g.listings.length>1:
   scope==='uncovered'?!g.covered:g.scope===scope;
  return visible&&terms.every(t=>g.search.includes(t));
 });
}

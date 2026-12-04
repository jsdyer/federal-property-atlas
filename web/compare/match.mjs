import {folded} from '../model.mjs';
export const provinces={BC:'British Columbia',NS:'Nova Scotia'};

export function compare(parcels, listings){
 const groups=new Map();
 function add(row,side){
  const region=Object.keys(provinces).find(k=>provinces[k]===row.province);
  if(!region || typeof row.property!=='string' || !row.property.trim())return;
  const key=region+'-'+row.property;
  if(!groups.has(key))groups.set(key,{region,property:row.property,parcels:[],listings:[]});
  groups.get(key)[side].push(row);
 }
 for(const row of parcels)add(row,'parcels');
 for(const row of listings)if(/^(bank|sale)-/.test(row.id))add(row,'listings');
 return [...groups.values()].map(g=>({
  ...g,scope:g.parcels.length?(g.listings.length?'both':'directory'):'listing',
  search:folded([...g.parcels,...g.listings].flatMap(r=>[r.property,r.title,r.place,r.address,r.owner,r.kind,r.status]).join(' '))
 })).sort((a,b)=>a.property.localeCompare(b.property)||a.region.localeCompare(b.region));
}

export function select(groups,{region,property,scope,q}){
 const terms=folded(q).split(/\s+/);
 return groups.filter(g=>(!region||region===g.region)&&(property?property===g.property:
  scope===g.scope&&terms.every(t=>g.search.includes(t))));
}

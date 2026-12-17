import {folded,selectRows,quote,phrase,phraseTest} from './model.mjs?v=phrase';
import {config, details, columns, qualifies, extraTerms, sorts} from './project.mjs?v=site-regions';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const v=document.createElement(tag);if(text!==undefined)v.textContent=text;if(cls)v.className=cls;return v};
export {el};
function link(label,url){const a=el('a',label);a.href=url;return a}
export {link};
const map=L.map('map',{preferCanvas:true,scrollWheelZoom:false,zoomControl:true,maxZoom:18}).setView([49,-95],3);
const areas=L.layerGroup().addTo(map), marks=L.layerGroup().addTo(map);
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
fetch('./basemap.json').then(r=>r.json()).then(data=>{
 const shape=L.geoJSON(data,{interactive:false,style:f=>({color:'#97ad9b',weight:1,fillColor:f.properties.country==='Canada'?'#dae1cc':'#e7e5d8',fillOpacity:1})});areas.addLayer(shape);shape.bringToBack();
}).catch(()=>{$('mapnote').textContent='The regional outline could not load. Street map and record lists are still available.'});
tiles.on('tileerror',()=>{$('mapnote').textContent='Some street tiles are unavailable. The regional outlines and record points remain available.'});
$('streets').onchange=()=>{if($('streets').checked){tiles.addTo(map);map.removeLayer(areas)}else{map.removeLayer(tiles);areas.addTo(map);areas.eachLayer(s=>s.bringToBack())}};
let records=[], filtered=[],selected=null,start=0,manifest, generation=0, loading=true;
const defaultOrder=(a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id);
const perPage=24;
function options(id,list,first){
 const input=$(id);const current=input.value;
 input.replaceChildren(new Option(first,''),...Array.from(new Set(list.filter(Boolean))).sort((a,b)=>a.localeCompare(b)).map(x=>new Option(x,x)));
 if([...input.options].some(x=>x.value===current))input.value=current;
}
function gridMarkers(){
 marks.clearLayers();const bins=new Map(),bounds=map.getBounds().pad(.1), zoom=map.getZoom();
 for(const r of filtered){
  if(!r.geo||!bounds.contains(r.geo))continue;
  const p=map.project(r.geo,zoom),cell=zoom<12?44:20,key=Math.floor(p.x/cell)+','+Math.floor(p.y/cell);
  if(!bins.has(key))bins.set(key,[]);bins.get(key).push(r);
 }
 for(const group of bins.values()){
  const first=group[0],cluster=group.length>1, marker=L.circleMarker(first.geo,{radius:cluster?Math.min(18,8+Math.log2(group.length)*1.7):6,weight:2,color:'#fffdf4',fillColor:cluster?'#145370':'#b65312',fillOpacity:.94}).addTo(marks);
  if(group.includes(selected)) {
   L.circleMarker(first.geo,{radius:marker.getRadius()+3,weight:3,color:'#401777',fill:false,interactive:false}).addTo(marks);
  }
  const point=map.latLngToContainerPoint(first.geo);
  marker.bindTooltip(el('span',cluster?group.length+' records':first.title),{
   direction:point.y<=map.getSize().y/2?'bottom':'top',opacity:1
  });
  marker.on('tooltipopen',({tooltip})=>{
   // Leaflet positions the label relative to a zero-width pane. Give it room
   // to wrap at words, then keep it inside the map near either edge.
   const label=tooltip.getElement(), bounds=map.getContainer().getBoundingClientRect();
   label.style.maxWidth=Math.min(280,bounds.width-16)+'px';
   label.style.removeProperty('--shift');
   tooltip.update();
   const box=label.getBoundingClientRect();
   const shift=Math.max(bounds.left+8-box.left,Math.min(0,bounds.right-8-box.right));
   label.style.setProperty('--shift',shift+'px');
  });
  marker.on('click',()=>{
   if(cluster&&zoom<17){map.fitBounds(group.map(x=>x.geo),{padding:[40,40],maxZoom:zoom+3});return}
   if(cluster){
    const div=el('div');div.append(el('strong',group.length+' records here'));const box=el('div',undefined,'map-group');div.append(box);
    for(const row of group){const b=el('button',row.title);b.onclick=()=>{map.closePopup();pick(row,false)};box.append(b)}marker.bindPopup(div,{maxWidth:Math.min(280,map.getSize().x-64)}).openPopup();
   } else pick(first,false);
  });
 }
}
map.on('moveend zoomend',gridMarkers);
function frame(){
 const pts=filtered.filter(x=>x.geo).map(x=>x.geo);
 if(pts.length)map.fitBounds(pts,{padding:[24,24],maxZoom:12});
 else map.setView(config.center,config.zoom);
 gridMarkers();
}
function pick(row,move=true){
 selected=row;$('detail').replaceChildren();
 if(row){const d=$('detail');const h=el('h2',row.title);d.append(el('p',row.kind+' · '+row.status,'eyebrow'),h,el('p',[row.place,row.province].filter(Boolean).join(', '),'subtitle'));details(row,d,manifest.siteRegions);
  if(move&&row.geo){map.setView(row.geo,Math.max(12,map.getZoom()))}
 }else $('detail').append(el('p','No matching record.'));
 gridMarkers();drawList();const u=new URL(location.href);if(row)u.searchParams.set('id',row.id);else u.searchParams.delete('id');for(const id of ['query','kind','status','owner','extra','order']){const key=id==='query'?'q':id,val=$(id).value;if(val)u.searchParams.set(key,val);else u.searchParams.delete(key)}history.replaceState(null,'',u);
}
function drawList(){
 const wrap=$('recordlist');wrap.replaceChildren();
 for(const row of filtered.slice(start,start+perPage)){
  const li=el('li'),btn=el('button');btn.type='button';btn.className=row.id===selected?.id?'active':'';
  btn.setAttribute('aria-pressed',String(row.id===selected?.id));btn.append(el('strong',row.title),el('small',[row.place,row.province].filter(Boolean).join(' · ')));btn.append(el('small','Property '+row.property+' · Parcel '+row.parcel));
  btn.onclick=()=>{
   pick(row);
   if(matchMedia('(max-width:680px)').matches)$('detail').focus();
   else wrap.querySelector('.active')?.focus({preventScroll:true});
  };li.append(btn);wrap.append(li)
 }
 $('paging').textContent=filtered.length?(start+1)+'–'+Math.min(start+perPage,filtered.length)+' of '+filtered.length.toLocaleString('en-CA'):'0 results';
 $('prev').disabled=start===0;$('next').disabled=start+perPage>=filtered.length;
}
function explainSearch() {
 const note=$('search-note'), raw=$('query').value.trim();
 const exact=phrase(raw), name=exact||raw;
 note.hidden=true;
 note.replaceChildren();
 if (!name || name.includes('"') || (!exact && !/\s/.test(name))) return;
 const count=exact ? filtered.length : filtered.filter(phraseTest(name)).length;
 if (!exact && filtered.length && count===filtered.length) return;
 const message=!count
  ? 'No parcel in these filters contains the full phrase “'+name+'”.'
  : count.toLocaleString('en-CA')+' with the full phrase “'+name+'”.';
 note.append(el('p',message+(!exact && filtered.length?' The list can match separate words and parts of words in different fields.':'')));
 const toggle=el('button',exact?'Search words separately':'Require full phrase');
 toggle.onclick=()=>{
   $('query').value=exact?name:'"'+name+'"';
   render();
   $('query').focus();
 };
 note.append(toggle);
 if (!count) {
   const params=new URLSearchParams({region:$('region').value,q:name});
   note.append(link('Search housing and sale listings in Surplus Crown →','https://coolcode.ca/surplus-crown/?'+params));
 }
 note.hidden=false;
}
function render(fit=true,preferred){
 if(loading)return;
 const old=selected?.id;
 filtered=selectRows(records,$('query').value,$('kind').value,$('status').value,$('owner').value,r=>qualifies(r,$('extra').value));
 explainSearch();
 const order=sorts.find(x=>x[0]===$('order').value);
 if(order?.[2])filtered.sort((a,b)=>order[2](a,b)||defaultOrder(a,b));
 start=0;
 const choice=preferred?filtered.find(r=>r.id===preferred):filtered.find(r=>r.id===old)||filtered[0];
 if(choice){start=Math.floor(filtered.indexOf(choice)/perPage)*perPage;}
 $('count').textContent=filtered.length.toLocaleString('en-CA')+(filtered.length===1?' matching record · ':' matching records · ')+filtered.filter(x=>x.geo).length.toLocaleString('en-CA')+' mapped';
 pick(choice,false);if(preferred&&!choice)$('detail').replaceChildren(el('h2','Record unavailable'),el('p','This record ID is absent from the selected region or current filters. Clear filters or select a listed record.'));if(fit)frame();
}
async function read(file){const r=await fetch(file);if(!r.ok)throw Error('Record file failed');return r.json()}
async function region(preferred, initial){
 const version=++generation; const g=$('region').value;
 $('search-note').hidden=true;
 loading=true;records=[];filtered=[];selected=null;start=0;marks.clearLayers();drawList();
 $('detail').replaceChildren();$('export').disabled=true;
 $('count').textContent=g==='CA'?'Loading parcels across Canada…':'Loading '+config.groups[g]+'…';
 const keys=g==='CA'?manifest.groups:[g];
 let data,names;
 try{
  const [files,picks]=await Promise.all([Promise.all(keys.map(k=>read('./data/'+k+'.json'))),read('./familiar.json')]);
  data=files.flat();names=new Map(picks.map(([,key,name])=>[key,name]));
  if(!data.length || (g==='CA' && data.length!==manifest.count))throw Error('Incomplete edition');
 }catch(e){if(version===generation)fail();return}
 if(version!==generation)return;
 loading=false;$('export').disabled=false;
 records=data.map(r=>({...r,search:folded([r.title,r.province,r.place,r.address,r.id,r.property,r.kind,r.status,r.owner,names.get(r.id),...extraTerms(r)].join('\n'))})).sort((a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 options('kind',records.map(r=>r.kind),config.allKind);options('owner',records.map(r=>r.owner),config.allOwner);options('status',records.map(r=>r.status),config.allStatus);
 const places=[...new Set(records.flatMap(r=>[r.place,names.get(r.id)]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 $('places').replaceChildren(...places.map(place=>new Option(place,place)));
 if(initial)for(const k of ['kind','status','owner','extra','order']){const val=initial.get(k);if([...$(k).options].some(o=>o.value===val))$(k).value=val}
 const u=new URL(location.href);u.searchParams.set('region',g);history.replaceState(null,'',u);render(true,preferred);
}
function fail(){ $('export').disabled=true;$('count').textContent='The record file could not load. Reload this page to try again.'; }
$('region').onchange=()=>{for(const id of ['query','kind','owner','status','extra'])$(id).value='';region().catch(fail)};
$('query').oninput=()=>render();
for(const id of ['kind','status','owner','extra','order'])$(id).onchange=()=>render();
$('clear').onclick=()=>{for(const id of ['query','kind','status','owner','extra','order'])$(id).value='';render()};
$('prev').onclick=()=>{start=Math.max(0,start-perPage);drawList()};$('next').onclick=()=>{start+=perPage;drawList()};
$('frame').onclick=frame;
$('export').onclick=()=>{
 const fields=columns(), text=[fields.map(f=>quote(f[0])),...filtered.map(r=>fields.map(f=>quote(f[1](r))))].map(row=>row.join(',')).join('\r\n');
 const href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=link('Download',href);a.download=config.slug+'-'+$('region').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000)
};
async function startApp(){
 manifest=await read('./data/status.json');
 const qs=new URLSearchParams(location.search);
 $('region').add(new Option('All Canada','CA'));
 for(const g of [...manifest.groups].sort((a,b)=>config.groups[a].localeCompare(config.groups[b])))$('region').add(new Option(config.groups[g]||g,g));
 $('region').value=manifest.groups.includes(qs.get('region'))?qs.get('region'):config.defaultGroup;
 $('order').replaceChildren(...sorts.map(([v,l])=>new Option(l,v)));
 $('extra').replaceChildren(...config.extras.map(([v,l])=>new Option(l,v)));
 $('retrieved').textContent='Retrieved '+manifest.retrieved+' · '+manifest.count.toLocaleString('en-CA')+' parcels · '+manifest.properties.toLocaleString('en-CA')+' properties · '+manifest.mapped.toLocaleString('en-CA')+' parcels mapped';
 for(const s of manifest.sources)$('sources').append(link(s.name,s.url));
 $('region').disabled=false;
 $('query').value=qs.has('q')?qs.get('q'):(qs.has('id')?'':config.defaultQuery);
 await region(qs.get('id'),qs);
 if(location.hash==='#detail')$('detail').scrollIntoView();
}
startApp().catch(fail);

const palette={2026:'#c44122',2025:'#057e79',2024:'#7151c6',2023:'#cc8000',2022:'#126abc',2021:'#bd317d'};
let subset=null, shown=trips;
const map=L.map('map',{scrollWheelZoom:false,zoomSnap:0.1,minZoom:0,maxZoom:10,
  maxBounds:[[-85,-190],[85,190]],attributionControl:false}).setView([35,20],2);
L.control.attribution({prefix:false}).addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a> · <a href="https://leafletjs.com/">Leaflet</a>').addTo(map);
const pins=L.layerGroup().addTo(map);
const world=topojson.feature(worldData,worldData.objects.countries);
// Keep date-line vertices on the same side as the rest of each polygon.
  for(const {geometry:g,properties} of world.features){
    if(properties.name==='Antarctica') continue;
    for(const poly of g.type==='Polygon'?[g.coordinates]:g.coordinates){
      for(const ring of poly){
        for(let i=1;i<ring.length;i++){
          const jump=ring[i][0]-ring[i-1][0];
          if(Math.abs(jump)>180) ring[i][0]-=360*Math.sign(jump);
        }
        const mid=ring.reduce((sum,p)=>sum+p[0],0)/ring.length;
        if(Math.abs(mid)>180) for(const p of ring) p[0]-=360*Math.sign(mid);
      }
    }
  }
let visited=new Set();
const style=f=>({color:'#9daea1',weight:.7,fillOpacity:1,fillColor:visited.has(f.properties.name)?'#efd2a6':'#faf6e9'});
const land=L.geoJSON(world,{style,interactive:false,renderer:L.canvas()}).addTo(map);

function draw(){
  pins.clearLayers();
  const groups=[];
  for(const trip of shown){
    for(const [name] of trip[3]){
      const loc=coordinates[name], xy=map.latLngToLayerPoint(loc);
      let group=groups.find(g=>xy.distanceTo(g.xy)<38);
      if(!group){
        group={xy,loc,rows:new Set(),names:new Set()};
        groups.push(group);
      }
      group.rows.add(trip);
      group.names.add(name);
    }
  }
  for(const {loc,rows,names} of groups){
    const yrs=unique([...rows].map(t=>t[0])).sort().reverse();
    const label=[...names].join(', ')+' · '+yrs.join(', ');
    const step=100/yrs.length;
    const paint=yrs.length===1?palette[yrs[0]]:'conic-gradient('+yrs.map((y,i)=>palette[y]+' '+i*step+'% '+(i+1)*step+'%').join(',')+')';
    const size=rows.size>1?36:23;
    const icon=L.divIcon({className:'pin',iconSize:[size,size],html:rows.size>1?'<span>'+rows.size+'</span>':''});
    const marker=L.marker(loc,{icon,alt:label}).addTo(pins);
    marker.getElement().style.background=paint;
    marker.getElement().setAttribute('aria-label',label);
    marker.bindTooltip(label,{direction:'top',offset:[0,-10],permanent:shown.length===1&&groups.length<=2});
    marker.on('click',()=>{
      if(selected) return;
      if(rows.size===1){
        selectTrip([...rows][0]);
        return;
      }
      subset=rows;
      render();
      if(names.size>1 && rows.size>1) map.fitBounds([...names].map(n=>coordinates[n]),{padding:[34,65],maxZoom:9,animate:false});
    });
  }
}
function frame(){
  if(shown.length) map.fitBounds(places(shown).map(p=>coordinates[p]),{padding:[map.getSize().x<480?24:43,64],maxZoom:shown.length===1 && shown[0][3].length>1?9:7,animate:false});
  draw();
}
function showMap(rows){
  shown=rows;
  visited=new Set(countries(rows));
  land.setStyle(style);
  for(const chip of $('legend').children) chip.setAttribute('aria-pressed',String(chip.dataset.year===$('year').value));
  const title=rows.length===1?rows[0][2]+' · '+rows[0][1]+' '+rows[0][0]:[place,$('country').value,rows.length+' trips'].filter(Boolean).join(' · ');
  $('selection').textContent=title+' · '+visited.size+(visited.size===1?' country':' countries')+' · '+places(rows).length+(places(rows).length===1?' destination':' destinations');
  frame();
}
map.on('zoomend',draw);
new ResizeObserver(()=>{map.invalidateSize();frame()}).observe($('map'));

for(const y of years){
  const chip=document.createElement('button');
  chip.dataset.year=y;
  chip.style.setProperty('--year',palette[y]);
  chip.innerHTML=y+' <span>'+count(y)+'</span>';
  chip.setAttribute('aria-label',y+' · '+count(y)+(count(y)===1?' trip':' trips'));
  chip.onclick=()=>{const active=$('year').value===y;clear();$('year').value=active?'':y;render()};
  $('legend').append(chip);
}
$('world').onclick=()=>{clear();render()};
function revealSelection(){
  const list=$('entries');
  const current=list.querySelector('[aria-pressed="true"]');
  if(!current)return;
  const rect=current.getBoundingClientRect(), box=list.getBoundingClientRect();
  if(rect.top<box.top||rect.bottom>box.bottom)
    list.scrollTop+=rect.top-box.top-(box.height-rect.height)/2;
}
function selectTrip(trip){
  selected=selected===trip?null:trip;
  for(const button of $('entries').querySelectorAll('[data-trip]')){
    button.setAttribute('aria-pressed',String(trips[button.dataset.trip]===selected));
  }
  showMap(selected?[selected]:listed);
  revealSelection();
  const panel=$('journal').getBoundingClientRect();
  if(panel.top<0||panel.bottom>innerHeight) $('journal').scrollIntoView({block:'center'});
}
$('entries').onclick=e=>{
  const button=e.target.closest('button[data-trip]');
  if(button) selectTrip(trips[button.dataset.trip]);
};
render();

const $ = id => document.getElementById(id);
const unique = xs => [...new Set(xs)];
const countries = rows => unique(rows.flatMap(t => t[3].map(p=>p[1]))).sort();
const places = rows => unique(rows.flatMap(t=>t[3].map(p=>p[0])));
const years = unique(trips.map(t=>String(t[0]))).sort((a,b)=>b-a);
const count = y => trips.filter(t=>String(t[0])===y).length;
const best = years.reduce((a,b)=>count(a)>count(b)?a:b);
$('numbers').innerHTML = [[trips.length,'Trips together'],[countries(trips).length,'Countries'],[places(trips).length,'Unique destinations'],[trips.filter(t=>t[3].length>1).length,'Multi-stop trips']].map(([n,s])=>`<div><strong>${n}</strong>${s}</div>`).join('');
$('peak').textContent = 'Our busiest year was '+best+', with '+count(best)+' trips together.';
let oldest=false,place='',selected=null,listed=[];
function clear(){ selected=null; subset=null;
  $('year').value=''; $('country').value=''; place='';
}
function jump(){
  render(); location.hash='journal'; $('atlas').scrollIntoView();
}
for(const y of years) $('year').add(new Option(y,y));
function chart(destinations){
  $('destinations').setAttribute('aria-pressed',String(destinations));
  $('trip-count').setAttribute('aria-pressed',String(!destinations));
  const values=years.map(y=>destinations?places(trips.filter(t=>String(t[0])===y)).length:count(y));
  const max=Math.max(...values);
  const unit=destinations?'destination':'trip';
  $('peak').textContent=years[values.indexOf(max)]+' had the most '+unit+'s together ('+max+').';
  $('bars').replaceChildren();
  years.forEach((y,i)=>{
    const n=values[i], button=document.createElement('button');
    button.innerHTML=y+'<span><b style="width:'+100*n/max+'%"></b></span>'+n;
    button.querySelector('b').classList.toggle('best',n===max);
    button.setAttribute('aria-label',y+' · '+n+' '+unit+(n===1?'':'s'));
    button.onclick=()=>{clear(); $('year').value=y; jump()};
    $('bars').append(button);
  });
}
$('destinations').onclick=()=>chart(true);
$('trip-count').onclick=()=>chart(false);
chart(true);
for(const c of countries(trips)) $('country').add(new Option(c,c));
const repeats=places(trips).map(p=>[p,trips.filter(t=>places([t]).includes(p)).length]).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
for(const [p,n] of repeats.filter(x=>x[1]>=3)){
  const a=document.createElement('a');
  a.href='#atlas'; a.innerHTML=p+'<span>'+n+' trips ↗</span>';
  a.onclick=()=>{clear();place=p;render()};
  $('returns').append(a);
}
const longest=trips.reduce((a,b)=>a[3].length>b[3].length?a:b);
$('route').textContent='We visited '+repeats.length+' places more than once. Our trip with the most stops was the '+longest[2]+' in '+longest[0]+', with '+longest[3].length+' stops.';
function visitHistory(control,name,rows){
  const years=new Map();
  for(const [year] of rows) years.set(year,(years.get(year)||0)+1);
  const title=document.createElement('span');
  title.textContent=name+' ↗';
  const total=document.createElement('span');
  total.className='visit-count';
  total.textContent=rows.length+(rows.length===1?' visit':' visits');
  const dates=document.createElement('span');
  dates.className='visit-years';
  for(const [year,n] of [...years].sort((a,b)=>a[0]-b[0])){
    const yearLabel=document.createElement('span');
    yearLabel.textContent=(year||'Undated')+(n>1?' ×'+n:'');
    dates.append(yearLabel);
  }
  control.append(title,total,dates);
}
function setupDirectory(container){
  const toggle=document.getElementById('expand-places');
  const groups=[...container.querySelectorAll('details')];
  toggle.hidden=!groups.length;
  const sync=()=>toggle.textContent=groups.every(g=>g.open)?'Collapse all countries':'Expand all countries';
  for(const group of groups) group.ontoggle=sync;
  toggle.onclick=()=>{
    const expand=groups.some(g=>!g.open);
    for(const group of groups) group.open=expand;
    sync();
  };
  sync();
}
const directory=countries(trips).map(country=>{
  const names=unique(trips.flatMap(t=>t[3].filter(p=>p[1]===country).map(p=>p[0]))).sort((a,b)=>a.localeCompare(b));
  return {country,names};
}).sort((a,b)=>b.names.length-a.names.length);
$('breakdown').textContent=(places(trips).length-repeats.length)+' destinations on one trip each · '+repeats.length+' on multiple trips';
for(const {country,names} of directory){
  const card=document.createElement('details');
  card.innerHTML='<summary>'+country+'<strong>'+names.length+'</strong></summary>';
  for(const name of names){
    const link=document.createElement('a');
    link.href='#atlas';
    visitHistory(link,name,trips.filter(t=>t[3].some(([p,c])=>p===name&&c===country)));
    link.onclick=()=>{clear();place=name;render()};
    card.append(link);
  }
  $('by-country').append(card);
}
setupDirectory($('by-country'));
function render(){
  const y=$('year').value,c=$('country').value;
  const rows=trips.filter(t=>(!subset||subset.has(t))&&(!y||String(t[0])===y)&&(!c||countries([t]).includes(c))&&(!place||places([t]).includes(place)));
  if(oldest) rows.reverse();
  listed=rows;
  if(!rows.includes(selected)) selected=null;
  $('clear').hidden=!(y||c||place||subset);
  showMap(selected?[selected]:rows);
  $('status').textContent=(place?place+' · ':'')+rows.length+' of '+trips.length+' trips · '+places(rows).length+(places(rows).length===1?' destination':' destinations');
  let prev;
  $('entries').innerHTML=rows.map(t=>{
    const [year,date,title,stops]=t;
    const heading=year===prev?'':'<h3 style="--year:'+palette[year]+'">'+year+'</h3>';
    prev=year;
    const detail=stops.length>2?'<span class="detail">'+places([t]).join(' · ')+'</span>':'';
    return `${heading}<article><button data-trip="${trips.indexOf(t)}" style="--year:${palette[year]}" aria-pressed="${selected===t}"><b>${title}</b><span>${date} ${year} · ${countries([t]).join(' & ')}</span>${detail}</button></article>`;
  }).join('')||'<p>No trips match this combination.</p>';
  $('entries').scrollTop=0;
  if(selected) revealSelection();
}
$('country').onchange=$('year').onchange=()=>{selected=null;subset=null;place='';render()};
$('order').onclick=()=>{oldest=!oldest;$('order').textContent=oldest?'Oldest first ↑':'Newest first ↓';render()};
$('clear').onclick=()=>{clear();render()};

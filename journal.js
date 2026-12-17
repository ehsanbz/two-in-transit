const $ = id => document.getElementById(id);
const unique = xs => [...new Set(xs)];
const countries = rows => unique(rows.flatMap(t => t[3].map(p=>p[1]))).sort();
const places = rows => unique(rows.flatMap(t=>t[3].map(p=>p[0])));
const total = Object.values(totals).reduce((a,b)=>a+b,0);
const percent = (n,d) => Math.round(n*100/d)+'%';
const years = Object.keys(totals).reverse();
const count = y => trips.filter(t=>String(t[0])===y).length;
const best = years.reduce((a,b)=>count(a)>count(b)?a:b);
$('numbers').innerHTML = [[trips.length,'Trips together'],[countries(trips).length,'Countries'],[places(trips).length,'Distinct stops'],[percent(trips.length,total),'Of all '+total+' trips']].map(([n,s])=>`<div><strong>${n}</strong>${s}</div>`).join('');
$('peak').textContent = 'Our busiest year was '+best+', with '+count(best)+' trips together. Across six years, we took '+trips.length+' trips together and '+(total-trips.length)+' apart.';
let oldest=false,place='',selected=null,listed=[];
function clear(){ selected=null; subset=null;
  $('year').value=''; $('country').value=''; place='';
}
function jump(){
  render(); location.hash='journal'; $('atlas').scrollIntoView();
}
for(const y of years){
  $('year').add(new Option(y,y));
  const n=count(y), d=totals[y], button=document.createElement('button');
  button.innerHTML=`${y}<span style="width:${100*d/Math.max(...Object.values(totals))}%"><b class="${y===best?'best':''}" style="width:${n*100/d}%"></b></span>${n} / ${d}<em>${percent(n,d)}</em>`;
  button.setAttribute('aria-label',y+' • '+n+' together, '+(d-n)+' apart, '+percent(n,d)+' together');
  button.onclick=()=>{clear(); $('year').value=y; jump()};
  $('bars').append(button);
}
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
function render(){
  const y=$('year').value,c=$('country').value;
  const rows=trips.filter(t=>(!subset||subset.has(t))&&(!y||String(t[0])===y)&&(!c||countries([t]).includes(c))&&(!place||places([t]).includes(place)));
  if(oldest) rows.reverse();
  listed=rows;
  if(!rows.includes(selected)) selected=null;
  $('clear').hidden=!(y||c||place||subset);
  showMap(selected?[selected]:rows);
  $('status').textContent=(place?place+' · ':'')+rows.length+' of '+trips.length+' trips · '+places(rows).length+' stops';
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

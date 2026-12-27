
(()=>{'use strict';
const spec=JSON.parse(document.getElementById('spec').textContent);
const $=(s)=>document.querySelector(s), root=$('#chart-root'), details=$('#details');
const colors=['#a6babb','#216a6d','#5b9596','#bf5a44'];
const fmt=(p,r)=>r.display??(typeof p.precision==='number'?r.v.toFixed(p.precision):r.v.toLocaleString('en-US',{maximumFractionDigits:3}));
const valueText=(p,r)=>fmt(p,r)+(p.unit==='%'?'%':'');
function make(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;}
function detail(p,r,group){
 const text=[p.title,group,r.label].filter(Boolean).join(' · ');
 details.replaceChildren(make('span','detail-name',text),make('strong','detail-number',valueText(p,r)+(p.unit==='%'?'':' '+p.unit)));
}
let pinned=null;
function choose(el,p,r,group){
 const key=()=>detail(p,r,group);
 el.addEventListener('mouseenter',key);el.addEventListener('focus',key);
 el.addEventListener('mouseleave',()=>{if(pinned)pinned();});
 el.addEventListener('click',()=>{document.querySelectorAll('[aria-pressed="true"]').forEach(e=>e.setAttribute('aria-pressed','false'));el.setAttribute('aria-pressed','true');pinned=key;key();});
 el.setAttribute('aria-pressed','false');
}
function bar(p,r,i,group,rowCount){
 const btn=make('button','bar-row');btn.type='button';btn.setAttribute('aria-label',[p.title,group,r.label,valueText(p,r),p.unit].filter(Boolean).join(' '));
 const label=make('span','bar-label',r.label), track=make('span','track'),mark=make('span','bar-mark'),value=make('span','bar-value',valueText(p,r));
 const all=p.groups?p.groups.flatMap(g=>g.rows):p.rows,max=p.max??Math.max(...all.map(d=>Math.abs(d.v)))*1.04;
 const isDiverge=spec.type==='diverge';
 const color=p.colors?.[i]??(isDiverge?(r.v<0?colors[3]:colors[1]):colors[r.color??(p.uniform?1:rowCount===2?i:i===rowCount-1?1:i===0?0:2)]??colors[1]);
 mark.style.background=color;
 if(isDiverge){track.classList.add('diverging');mark.style.width=(Math.abs(r.v)/max*50)+'%';mark.style.left=r.v<0?(50-Math.abs(r.v)/max*50)+'%':'50%';value.textContent=(r.v>0?'+':'')+valueText(p,r);}
 else mark.style.width=(r.v/max*100)+'%';
 if(p.benchmark){const benchmark=make('i','benchmark');benchmark.style.left=(p.benchmark/max*100)+'%';track.append(benchmark);}
 track.append(mark);btn.append(label,track,value);choose(btn,p,r,group);return btn;
}
function panel(p){
 const section=make('section','panel'+(p.groups?' group-panel':'')+(((p.rows?.length>8)||p.groups)?' wide':''));
 const head=make('div','panel-title');head.append(make('h3','',p.title),make('span','unit',p.unit));section.append(head);
 if(p.groups){
  for(const g of p.groups){const item=make('div','group');item.append(make('h4','',g.label));g.rows.forEach((r,i)=>item.append(bar(p,r,i,g.label,g.rows.length)));section.append(item);}
 }else p.rows.forEach((r,i)=>section.append(bar(p,r,i,null,p.rows.length)));
 if(p.change)section.append(make('div','change '+(p.change.startsWith('−')?'negative':'positive'),p.change));
 if(p.benchmark)section.append(make('div','tiny','الخط المرجعي: '+p.benchmark+' نقطة'));
 return section;
}
function line(p){
 const svgNS='http://www.w3.org/2000/svg';
 const sec=make('section','line-panel');const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('role','group');svg.setAttribute('aria-label',p.title);svg.setAttribute('viewBox','0 0 600 260');
 function add(tag,attrs={},text,parent=svg){const e=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;parent.append(e);return e;}
 const x0=47,x1=579,y0=18,y1=220,max=p.max,year=r=>{let n=Number(r.label.split('/')[0]);return n===1999?1999: n<100?2000+n:n;};
 const start=year(p.rows[0]),end=year(p.rows.at(-1));const x=r=>x0+(year(r)-start)/(end-start)*(x1-x0),y=r=>y1-r.v/max*(y1-y0);
 [0,10,20,30,40].forEach(v=>{const yy=y({v});add('line',{x1:x0,x2:x1,y1:yy,y2:yy,stroke:'#dee5e3'});add('text',{x:x0-8,y:yy+4,'text-anchor':'end',class:'tick'},v+'%');});
 add('polyline',{points:p.rows.map(r=>x(r)+','+y(r)).join(' '),fill:'none',stroke:colors[1],'stroke-width':'3.2','stroke-linejoin':'round'});
 p.rows.forEach((r,i)=>{const g=add('g',{tabindex:'0',role:'button','aria-label':r.label+' '+valueText(p,r),class:'point'});
 add('circle',{cx:x(r),cy:y(r),r:'15',fill:'transparent'},undefined,g);
 add('circle',{cx:x(r),cy:y(r),r:'5',fill:i===p.rows.length-1?colors[3]:colors[1],stroke:'white','stroke-width':'1.5'},undefined,g);
 add('text',{x:x(r),y:y(r)-12,'text-anchor':'middle',class:'point-value'},valueText(p,r),g);
 add('text',{x:x(r),y:240,'text-anchor':'end',transform:'rotate(-35 '+x(r)+' 240)',class:'tick'},r.label,g);
 choose(g,p,r);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.dispatchEvent(new MouseEvent('click'));}});
 });
 sec.append(svg);root.append(sec);
}
$('#heading').textContent=spec.title;
if(spec.note)$('#note').textContent=spec.note;else $('#note').remove();
if(spec.source)$('#source').textContent=spec.source;else $('#source').remove();
if(spec.type==='line')line(spec.panels[0]);else{root.classList.add(spec.panels.length>1?'multiple':'single');spec.panels.forEach(p=>root.append(panel(p))); if(spec.slug==='regions')root.querySelector('.panel').classList.add('wide'); if(spec.slug==='diseases')root.lastElementChild.classList.add('wide');}
const first=spec.panels[0],initial=first.groups?first.groups[0].rows.at(-1):first.rows.at(-1),group=first.groups?.[0].label;
pinned=()=>detail(first,initial,group);pinned();
const report=()=>{const secret=new URLSearchParams(location.hash.replace(/^#\??/,'')).get('secret');if(secret&&parent!==window){parent.postMessage({message:'height',value:String(Math.ceil(document.body.scrollHeight)),secret},'*')}};
new ResizeObserver(report).observe(document.body);window.addEventListener('load',report);
})();
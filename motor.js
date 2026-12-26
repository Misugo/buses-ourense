// Cálculo puro: sin red y sin DOM. Los minutos se cuentan desde las 00:00 (hora de Madrid) del día elegido.
(function(G){
const rad=Math.PI/180;
const dist=(a,b,c,d)=>{const x=(d-b)*rad*Math.cos((a+c)/2*rad),y=(c-a)*rad;return Math.sqrt(x*x+y*y)*6371000};
const andar=m=>Math.max(1,Math.ceil(m*1.3/78)); // callejeo x1,3 a 4,7 km/h
function madrid(d=new Date()){const p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).forEach(x=>p[x.type]=x.value);
 return{f:`${p.year}-${p.month}-${p.day}`,m:+p.hour*60+ +p.minute}}
const suma=(f,n)=>{const d=new Date(f+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dsem=f=>new Date(f+'T12:00:00Z').getUTCDay();
const especial=f=>['12-24','12-25','12-31','01-01'].includes(f.slice(5));
function servicios(D,f){const w=dsem(f),s=[w===0||D.festivos.includes(f)?'f':w===6?'s':'l'];if(w===5)s.push('nv');if(w===6)s.push('ns');return s}
const tipoDia=(D,f)=>({f:dsem(f)===0?'domingo':'festivo',s:'sábado',l:'laborable'})[servicios(D,f)[0]];
// salidas de un recorrido entre dos minutos, mirando también el servicio de ayer (nocturnas) y el de mañana
function salidas(D,r,f,desde,hasta){const o=[];for(const k of[-1,0,1]){const g=suma(f,k);for(const s of servicios(D,g))for(const m of r.h[s]||[]){const t=m+k*1440;if(t>=desde&&t<=hasta)o.push({t,serv:g})}}return o.sort((a,b)=>a.t-b.t)}
function cercanas(D,la,lo,max){return Object.entries(D.paradas).map(([id,p])=>({id,n:p[0],la:p[1],lo:p[2],d:dist(la,lo,p[1],p[2])})).filter(p=>p.d*1.3<=max).sort((a,b)=>a.d-b.d)}
function proximos(D,id,f,m,ventana=180){const o=[];for(const r of D.rec)r.p.forEach((p,i)=>{if(p[0]!==id||i===r.p.length-1)return;
  for(const s of salidas(D,r,f,m-p[2],m+ventana-p[2]))o.push({l:r.l,r,i,t:Math.round(s.t+p[2]),dest:r.p[r.p.length-1][1],nota:r.t,serv:s.serv,duda:p[3]==='d',cab:i===0&&p[2]===0})});
 const v=new Set;return o.sort((a,b)=>a.t-b.t).filter(x=>{const k=x.l+x.r.s+x.t;return v.has(k)?false:v.add(k)})}
function rutas(D,o,d,f,m,{maxA=900,maxB=900,ventana=240}={}){
 const A=new Map(cercanas(D,o[0],o[1],maxA).map(p=>[p.id,p])),B=new Map(cercanas(D,d[0],d[1],maxB).map(p=>[p.id,p])),out=[];
 D.rec.forEach((r,ri)=>{const op=[];
  r.p.forEach((a,i)=>{if(!A.has(a[0]))return;for(let j=i+1;j<r.p.length;j++){const b=r.p[j];if(B.has(b[0]))op.push({i,j,wa:andar(A.get(a[0]).d),wb:andar(B.get(b[0]).d),ta:a[2],tb:b[2]})}});
  if(!op.length)return;const mx=Math.max(...op.map(x=>x.ta));
  for(const s of salidas(D,r,f,m-mx,m+ventana)){let best=null;
   for(const x of op){const sube=Math.round(s.t+x.ta);if(m+x.wa>sube)continue;const baja=Math.round(s.t+x.tb),llega=baja+x.wb,c=llega+.6*(x.wa+x.wb);if(!best||c<best.c)best={c,...x,sube,baja,llega}}
   if(best)out.push({...best,l:r.l,r,ri,serv:s.serv,nota:r.t,sale:best.sube-best.wa,duda:r.p[best.i][3]==='d'||r.p[best.j][3]==='d'})}});
 out.sort((a,b)=>a.llega-b.llega||b.sube-a.sube);
 return{pie:andar(dist(o[0],o[1],d[0],d[1])),metros:Math.round(dist(o[0],o[1],d[0],d[1])*1.3),buses:out}}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const VAC=new Set('rua calle de do da dos das del la el os as o a avenida avda av praza plaza parque r c'.split(' '));
function buscar(D,q){const n=norm(q),w=n.split(' ').filter(x=>x);if(n.length<2)return[];const k=w.filter(x=>!VAC.has(x)),u=k.length?k:w;
 if(!D._i){D._i=D.lugares.map(x=>({n:x[0],la:x[1],lo:x[2],k:norm(x[0])}));const v=new Set;for(const[id,p]of Object.entries(D.paradas)){const t=norm(p[0]);if(v.has(t))continue;v.add(t);D._i.push({n:p[0],la:p[1],lo:p[2],k:t,parada:1})}}
 return D._i.map(x=>{const t=x.k.split(' ');if(!u.every(z=>t.some(y=>y.startsWith(z))))return null;const s=t.filter(y=>!VAC.has(y));let c=s.length-u.length+(x.parada?.6:0);if(!s[0]?.startsWith(u[0]))c+=1;if(w.length!==u.length&&!x.k.startsWith(w[0].slice(0,4)))c+=.3;return{...x,c}}).filter(Boolean).sort((a,b)=>a.c-b.c||a.n.localeCompare(b.n)).slice(0,12)}
const hora=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
G.Motor={dist,andar,madrid,suma,dsem,especial,servicios,tipoDia,salidas,cercanas,proximos,rutas,buscar,hora,norm};
})(typeof window==='undefined'?globalThis:window);

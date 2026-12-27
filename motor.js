// Cálculo puro: sin red y sin DOM. Los minutos se cuentan desde las 00:00 (hora de Madrid) del día elegido.
(function(G){
const rad=Math.PI/180;
const dist=(a,b,c,d)=>{const x=(d-b)*rad*Math.cos((a+c)/2*rad),y=(c-a)*rad;return Math.sqrt(x*x+y*y)*6371000};
let PASO=78; // metros por minuto: 78 normal, 55 tranquilo
const min=m=>Math.max(1,Math.ceil(m/PASO)),andar=m=>min(m*1.3); // sin red de calles: recta x1,3
const dec=s=>{const o=[];let i=0,a=0,b=0;const n=()=>{let r=0,h=0,c;do{c=s.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5}while(c>=32);return r&1?~(r>>1):r>>1};while(i<s.length){a+=n();b+=n();o.push([a/1e5,b/1e5])}return o};
// Red peatonal: rutas a pie calculadas dentro del móvil
class Red{
 constructor(w){this.n=w.n;this.e=w.e;this.g=w.g.map(dec);this.ady=Array.from({length:w.n},()=>[]);this.c=new Map;this.mem=new Map;
  w.e.forEach(([a,b],i)=>{this.ady[a].push(i);this.ady[b].push(i);const g=this.g[i];for(let j=1;j<g.length;j++){const u=g[j-1],v=g[j],k=Math.max(1,Math.ceil(dist(u[0],u[1],v[0],v[1])/120));for(let t=0;t<=k;t++){const q=this.k(u[0]+(v[0]-u[0])*t/k,u[1]+(v[1]-u[1])*t/k);let s=this.c.get(q);if(!s)this.c.set(q,s=new Set);s.add(i)}}})}
 k(a,b){return Math.floor(a*500)*100000+Math.floor(b*400)}
 ancla(la,lo){const id=la+','+lo;if(this.mem.has(id))return this.mem.get(id);let r=null;for(let R=1;R<=2&&!r;R++){const S=new Set;for(let x=-R;x<=R;x++)for(let y=-R;y<=R;y++)(this.c.get(this.k(la+x/500,lo+y/400))||[]).forEach(e=>S.add(e));
   const kx=Math.cos(la*rad);for(const e of S){const g=this.g[e];let ac=0;for(let j=1;j<g.length;j++){const u=g[j-1],v=g[j],ux=(v[1]-u[1])*kx,uy=v[0]-u[0],px=(lo-u[1])*kx,py=la-u[0],l=ux*ux+uy*uy,t=l?Math.max(0,Math.min(1,(px*ux+py*uy)/l)):0,d=Math.hypot(px-ux*t,py-uy*t)*111195,L=Math.sqrt(l)*111195;if(!r||d<r.d)r={d,e,j,p:[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t],m:ac+L*t};ac+=L}r&&r.e===e&&(r.tot=ac)}}
  if(r)r.m*=this.e[r.e][2]/(r.tot||1);this.mem.set(id,r);return r}
 desde(la,lo,max=3500){const a=this.ancla(la,lo);if(!a||a.d>300)return null;const D=new Float64Array(this.n).fill(Infinity),P=new Int32Array(this.n).fill(-1),[u,v,l]=this.e[a.e],H=[];
  const push=(d,n)=>{let i=H.length;H.push([d,n]);while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}},pop=()=>{const r=H[0],x=H.pop();if(H.length){H[0]=x;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[c],H[i]]=[H[i],H[c]];i=c}}return r};
  D[u]=a.d+a.m;push(D[u],u);if(a.d+l-a.m<D[v]){D[v]=a.d+l-a.m;push(D[v],v)}
  while(H.length){const[d,n]=pop();if(d>D[n]||d>max)continue;for(const e of this.ady[n]){const E=this.e[e],o=E[0]===n?E[1]:E[0],x=d+E[2];if(x<D[o]){D[o]=x;P[o]=e;push(x,o)}}}
  return{a,la,lo,D,P}}
 metros(t,la,lo){const b=this.ancla(la,lo);if(!b||b.d>300)return Infinity;const[u,v,l]=this.e[b.e];let m=Math.min(t.D[u]+b.m,t.D[v]+l-b.m)+b.d;if(b.e===t.a.e)m=Math.min(m,t.a.d+b.d+Math.abs(t.a.m-b.m));return m}
 camino(t,la,lo){const b=this.ancla(la,lo),fin=[la,lo],ini=[t.la,t.lo];if(!b)return[ini,fin];const[u,v,l]=this.e[b.e],tr=(e,q,hacia0)=>{const g=this.g[e.e];return hacia0?[q,...g.slice(0,e.j).reverse()]:[q,...g.slice(e.j)]};
  const mu=t.D[u]+b.m,mv=t.D[v]+l-b.m;if(b.e===t.a.e&&Math.abs(t.a.m-b.m)<=Math.min(mu,mv)){const g=this.g[b.e],A=t.a;return A.m<=b.m?[ini,A.p,...g.slice(A.j,b.j),b.p,fin]:[ini,A.p,...g.slice(b.j,A.j).reverse(),b.p,fin]}
  let n=mu<=mv?u:v,R=[fin,...tr(b,b.p,mu<=mv)];while(t.P[n]>=0){const e=t.P[n],E=this.e[e],g=this.g[e];R.push(...(E[1]===n?[...g].reverse():g));n=E[1]===n?E[0]:E[1]}
  const A=t.a,ha=tr(A,A.p,n===this.e[A.e][0]);return[...R,...ha.reverse(),ini].reverse()}
}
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
  for(const s of salidas(D,r,f,m-p[2],m+ventana-p[2]))o.push({l:r.l,r,ri:D.rec.indexOf(r),i,t0:s.t,t:Math.round(s.t+p[2]),dest:r.d,nota:r.t,serv:s.serv,duda:p[3]==='d',cab:i===0&&p[2]===0})});
 const v=new Set;return o.sort((a,b)=>a.t-b.t).filter(x=>{const k=x.l+x.r.s+x.t;return v.has(k)?false:v.add(k)})}
// paradas a las que se llega andando, con metros por calle si hay red
function apie(D,red,la,lo,max){const t=red&&red.desde(la,lo,max+600);return{t,ps:cercanas(D,la,lo,max*1.3).map(p=>{const m=t?red.metros(t,p.la,p.lo):Infinity;return{...p,m:isFinite(m)?m:p.d*1.3,calle:isFinite(m)}}).filter(p=>p.m<=max).sort((a,b)=>a.m-b.m)}}
function rutas(D,red,o,d,f,m,{max=1000,ventana=240}={}){
 const a=apie(D,red,o[0],o[1],max),z=apie(D,red,d[0],d[1],max),A=new Map(a.ps.map(p=>[p.id,p])),B=new Map(z.ps.map(p=>[p.id,p])),out=[];
 const tl=red&&red.desde(o[0],o[1],9000);let mp=tl?red.metros(tl,d[0],d[1]):Infinity;if(!isFinite(mp))mp=dist(o[0],o[1],d[0],d[1])*1.3;const pie=min(mp);
 D.rec.forEach((r,ri)=>{const op=[];
  r.p.forEach((q,i)=>{if(!A.has(q[0]))return;for(let j=i+1;j<r.p.length;j++){const b=r.p[j];if(B.has(b[0])){const wa=min(A.get(q[0]).m),wb=min(B.get(b[0]).m);if(wa+wb<pie)op.push({i,j,wa,wb,ta:q[2],tb:b[2]})}}});
  if(!op.length)return;const mx=Math.max(...op.map(x=>x.ta));
  for(const s of salidas(D,r,f,m-mx,m+ventana)){let best=null;
   for(const x of op){const sube=Math.round(s.t+x.ta);if(m+x.wa>sube)continue;const baja=Math.round(s.t+x.tb),llega=baja+x.wb,c=llega+.6*(x.wa+x.wb);if(!best||c<best.c)best={c,...x,sube,baja,llega}}
   if(best)out.push({...best,l:r.l,r,ri,nota:r.t,sale:best.sube-best.wa,duda:r.p[best.i][3]==='d'||r.p[best.j][3]==='d'})}});
 out.sort((a,b)=>a.llega-b.llega||b.sube-a.sube);
 // una opción por línea y sentido, con sus salidas siguientes
 const g=new Map;for(const b of out){const k=b.l+b.r.s.slice(0,6);if(!g.has(k))g.set(k,{...b,luego:[]});else g.get(k).luego.push(b.sube)}
 return{pie,metros:Math.round(mp),buses:[...g.values()],to:tl||a.t,td:z.t}}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const VAC=new Set('rua calle de do da dos das del la el os as o a avenida avda av praza plaza parque r c'.split(' '));
function buscar(D,q){const n=norm(q),w=n.split(' ').filter(x=>x);if(n.length<2)return[];const k=w.filter(x=>!VAC.has(x)),u=k.length?k:w;
 if(!D._i){D._i=D.lugares.map(x=>({n:x[0],la:x[1],lo:x[2],k:norm(x[0])}));const v=new Set;for(const[id,p]of Object.entries(D.paradas)){const t=norm(p[0]);if(v.has(t))continue;v.add(t);D._i.push({n:p[0],la:p[1],lo:p[2],k:t,parada:1})}}
 return D._i.map(x=>{const t=x.k.split(' ');if(!u.every(z=>t.some(y=>y.startsWith(z))))return null;const s=t.filter(y=>!VAC.has(y));let c=s.length-u.length+(x.parada?.6:0);if(!s[0]?.startsWith(u[0]))c+=1;if(w.length!==u.length&&!x.k.startsWith(w[0].slice(0,4)))c+=.3;return{...x,c}}).filter(Boolean).sort((a,b)=>a.c-b.c||a.n.localeCompare(b.n)).reduce((o,x)=>{const s=x.k.split(' ').filter(y=>!VAC.has(y)).join(' ');if(o.length<10&&!o.some(y=>y.s===s&&dist(x.la,x.lo,y.la,y.lo)<450))o.push({...x,s});return o},[])}
const hora=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
G.Motor={Red,dec,min,apie,paso:v=>PASO=v,dist,andar,madrid,suma,dsem,especial,servicios,tipoDia,salidas,cercanas,proximos,rutas,buscar,hora,norm};
})(typeof window==='undefined'?globalThis:window);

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
// Moucho (14A y 14B): viernes, sábados y vísperas de festivo. En las vísperas, el horario del viernes, que es el más corto: Avanza no dice cuál es
function servicios(D,f){const w=dsem(f),s=[w===0||D.festivos.includes(f)?'f':w===6?'s':'l'];if(['12-24','12-31'].includes(f.slice(5)))s.push('nn');else if(w===6)s.push('ns');else if(w===5||D.festivos.includes(suma(f,1)))s.push('nv');return s}
const tipoDia=(D,f)=>({f:dsem(f)===0?'domingo':'festivo',s:'sábado',l:'laborable'})[servicios(D,f)[0]];
// Cada parada lleva dos tiempos desde la salida: p[2], lo más pronto que puede pasar (el que se enseña, para no perder el bus), y p[4], lo más tarde
const pasa=(t,p)=>Math.floor(t+p[2]+1e-6),tarde=(t,p)=>Math.ceil(t+p[4]-1e-6);
// salidas de un recorrido entre dos minutos, mirando también el servicio de ayer (nocturnas) y el de mañana
function salidas(D,r,f,desde,hasta){const o=[];for(const k of[-1,0,1]){const g=suma(f,k);for(const s of servicios(D,g))for(const m of r.h[s]||[]){const t=m+k*1440;if(t>=desde&&t<=hasta)o.push({t,serv:g})}}return o.sort((a,b)=>a.t-b.t)}
function cercanas(D,la,lo,max){return Object.entries(D.paradas).map(([id,p])=>({id,n:p[0],la:p[1],lo:p[2],d:dist(la,lo,p[1],p[2])})).filter(p=>p.d*1.3<=max).sort((a,b)=>a.d-b.d)}
function proximos(D,id,f,m,ventana=180){const o=[];for(const r of D.rec)r.p.forEach((p,i)=>{if(p[0]!==id||i===r.p.length-1)return;
  for(const s of salidas(D,r,f,m-p[2],m+ventana-p[2]))o.push({l:r.l,r,ri:D.rec.indexOf(r),i,t0:s.t,t:pasa(s.t,p),dest:r.d,nota:r.t,serv:s.serv,duda:p[3]==='d',cab:i===0&&p[2]===0})});
 const v=new Set;return o.sort((a,b)=>a.t-b.t).filter(x=>{const k=x.l+x.r.s+x.t;return v.has(k)?false:v.add(k)})}
// paradas a las que se llega andando, con metros por calle si hay red
function apie(D,red,la,lo,max){const t=red&&red.desde(la,lo,max+600);return{t,ps:cercanas(D,la,lo,max*1.3).map(p=>{const m=t?red.metros(t,p.la,p.lo):Infinity;return{...p,m:isFinite(m)?m:p.d*1.3,calle:isFinite(m)}}).filter(p=>p.m<=max).sort((a,b)=>a.m-b.m)}}
// Preferencias: cuántos minutos de espera vale un minuto andando al elegir paradas y combinaciones
const MODOS={rapida:.6,andar:8,directa:.6},MARGEN=4,ESPERA=45; // margen mínimo y espera máxima en un transbordo
// paradas a las que se puede cambiar desde otra, con metros por calle
function vecinas(D,red,id){const c=D._v??=new Map,k=(red?'r':'')+id;if(c.has(k))return c.get(k);const[,la,lo]=D.paradas[id],t=red&&red.desde(la,lo,450);
 const v=cercanas(D,la,lo,400).map(p=>{const m=p.id===id?0:t?red.metros(t,p.la,p.lo):Infinity;return{id:p.id,m:isFinite(m)?m:p.d*1.3}}).filter(p=>p.m<=400);c.set(k,v);return v}
/** Viajes de o a d desde el minuto m: buses directos y con un transbordo, ordenados según modo (rapida, andar o directa).
 Cada viaje: {tr:[tramos],wa,wt,wb,andar,sale,llega,trans}; cada tramo: {l,r,ri,i,j,t0,sube,baja,luego,nota,duda}. */
function viajes(D,red,o,d,f,m,{max=1000,ventana=240,modo='rapida'}={}){
 const a=apie(D,red,o[0],o[1],max),z=apie(D,red,d[0],d[1],max),A=new Map(a.ps.map(p=>[p.id,min(p.m)])),B=new Map(z.ps.map(p=>[p.id,min(p.m)])),K=MODOS[modo]??.6,
  // lo que pesa cada minuto dentro del bus al elegir dónde cambiar: sin esto se pasaría de largo y volvería atrás por andar un minuto menos
  KB=modo==='andar'?1.2:.3;
 const tl=red&&red.desde(o[0],o[1],9000);let mp=tl?red.metros(tl,d[0],d[1]):Infinity;if(!isFinite(mp))mp=dist(o[0],o[1],d[0],d[1])*1.3;const pie=min(mp);
 const tramo=(ri,i,j,t)=>{const r=D.rec[ri];return{l:r.l,r,ri,i,j,t0:t,sube:pasa(t,r.p[i]),baja:pasa(t,r.p[j]),luego:[],nota:r.t,duda:r.p[i][3]==='d'||r.p[j][3]==='d'}};
 const mejor=(g,k,v)=>{const x=g.get(k);if(!x)g.set(k,{v,todos:[v]});else{x.todos.push(v);if(modo==='andar'?v.c<x.v.c||v.c===x.v.c&&v.llega<x.v.llega:v.llega<x.v.llega||v.llega===x.v.llega&&(v.c<x.v.c||v.c===x.v.c&&v.sube>x.v.sube))x.v=v}};
 const cierra=g=>[...g.values()].map(({v,todos})=>({...v,luego:[...new Set(todos.map(x=>x.sube))].filter(x=>x>v.sube).sort((p,q)=>p-q)}));
 // directos: uno por línea y sentido, con sus salidas siguientes
 const G=new Map;
 D.rec.forEach((r,ri)=>{const op=[];
  r.p.forEach((q,i)=>{if(!A.has(q[0]))return;for(let j=i+1;j<r.p.length;j++)if(B.has(r.p[j][0])){const wa=A.get(q[0]),wb=B.get(r.p[j][0]);if(wa+wb<pie)op.push({i,j,wa,wb,ta:q[2],tb:r.p[j][2]})}});
  if(!op.length)return;const mx=Math.max(...op.map(x=>x.ta));
  for(const s of salidas(D,r,f,m-mx,m+ventana)){let b=null;for(const x of op){const sube=Math.floor(s.t+x.ta+1e-6);if(m+x.wa>sube)continue;const llega=Math.floor(s.t+x.tb+1e-6)+x.wb,c=llega+K*(x.wa+x.wb);if(!b||c<b.c)b={...x,c,sube,llega,ri,t:s.t}}
   if(b)mejor(G,r.l+r.s.slice(0,6),b)}});
 let dir=cierra(G).map(b=>({tr:[{...tramo(b.ri,b.i,b.j,b.t),luego:b.luego}],wa:b.wa,wt:0,wb:b.wb,andar:b.wa+b.wb,sale:b.sube-b.wa,llega:b.llega,trans:0}));
 // con un transbordo: de cada parada por la que pasa el primer bus, a las que tiene al lado
 const T=new Map,fin=D.rec.map(r=>{const o=[];let b=null;for(let k=r.p.length-1;k>=0;k--){o[k]=b;const w=B.get(r.p[k][0]);if(w!=null){const c=r.p[k][2]+K*w;if(!b||c<b.c)b={j:k,wb:w,c}}}return o}),idx=new Map;
 fin.forEach((x,ri)=>x.forEach((b,k)=>{const id=D.rec[ri].p[k][0];if(b&&id)(idx.get(id)||idx.set(id,[]).get(id)).push({ri,k,b})}));
 const S=new Map,sal2=ri=>{if(!S.has(ri)){const r=D.rec[ri];S.set(ri,salidas(D,r,f,m-r.p.at(-1)[2],m+ventana+180).map(x=>x.t))}return S.get(ri)};
 D.rec.forEach((r,ri)=>{const ini=r.p.findIndex(q=>A.has(q[0]));if(ini<0)return;const mx=Math.max(...r.p.filter(q=>A.has(q[0])).map(q=>q[2]));
  for(const{t}of salidas(D,r,f,m-mx,m+ventana)){let q=null;
   for(let j=ini;j<r.p.length;j++){const id=r.p[j][0];if(!id)continue;
    if(q){const baja=tarde(t,r.p[j]);
     for(const v of vecinas(D,red,id)){const ps=idx.get(v.id);if(!ps)continue;const wt=v.m?min(v.m):0,listo=baja+wt+MARGEN;
      for(const{ri:r2,k,b}of ps){const R=D.rec[r2];if(R.l===r.l||q.wa+wt+b.wb>=pie)continue;const h=sal2(r2),tk=R.p[k][2];let x=0,y=h.length;while(x<y){const c=(x+y)>>1;Math.floor(h[c]+tk+1e-6)>=listo?y=c:x=c+1}
       if(x===h.length)continue;const sube2=Math.floor(h[x]+tk+1e-6);if(sube2-baja-wt>ESPERA)continue;const llega=pasa(h[x],R.p[b.j])+b.wb,andar=q.wa+wt+b.wb;
       mejor(T,r.l+r.s.slice(0,6)+'>'+R.l+R.s.slice(0,6),{c:llega+K*andar+KB*(r.p[j][2]-r.p[q.i][2]+R.p[b.j][2]-tk)-.1*q.sube,llega,andar,wa:q.wa,wt,wb:b.wb,sube:q.sube,u:[ri,q.i,j,t],w:[r2,k,b.j,h[x]]})}}}
    const w=A.get(id);if(w!=null){const sube=pasa(t,r.p[j]);if(m+w<=sube&&(!q||w<=q.wa))q={i:j,wa:w,sube}}}}});
 // elegidos los dos buses, el mejor sitio para cambiar entre ellos, aunque toque esperar más
 const canje=b=>{const[ri,i,,t]=b.u,[r2,,j2,h]=b.w,p=D.rec[ri].p,z=D.rec[r2].p;let c=Infinity,o=b;for(let j=i+1;j<p.length;j++)if(p[j][0])for(const v of vecinas(D,red,p[j][0])){const wt=v.m?min(v.m):0;
   for(let k=0;k<j2;k++){if(z[k][0]!==v.id||pasa(h,z[k])-tarde(t,p[j])-wt<MARGEN)continue;const x=K*wt+KB*(p[j][2]-z[k][2])+.01*wt;if(x<c-1e-9){c=x;o={...b,wt,andar:b.wa+wt+b.wb,u:[ri,i,j,t],w:[r2,k,j2,h]}}}}return o};
 let tra=cierra(T).map(canje).map(b=>{const t1=tramo(...b.u),t2=tramo(...b.w);t1.luego=b.luego;t2.luego=[...new Set(D.rec.flatMap((R,x)=>R.l===t2.l&&R.s===t2.r.s?R.p.flatMap((p,k)=>p[0]===t2.r.p[t2.i][0]&&R.p.slice(k+1).some(e=>e[0]===t2.r.p[t2.j][0])?sal2(x).map(h=>pasa(h,p)):[]):[]))].filter(x=>x>t2.sube).sort((p,q)=>p-q);
  return{tr:[t1,t2],wa:b.wa,wt:b.wt,wb:b.wb,andar:b.andar,sale:b.sube-b.wa,llega:b.llega,margen:t2.sube-tarde(t1.t0,t1.r.p[t1.j])-b.wt,trans:1}});
 // un transbordo solo merece la pena si gana algo claro a los directos, y a los otros transbordos
 const lp=m+pie,coste=x=>x.llega+K*x.andar;tra=tra.filter(t=>!dir.some(x=>modo==='andar'?coste(x)<=coste(t)+15:x.llega<=t.llega+4&&(x.sale>=t.sale-15||x.andar<=t.andar))&&(modo==='andar'||t.llega<lp||t.andar<=pie-15)); // ir a pie no es alternativa si es mucho rato
 tra=tra.filter(t=>!tra.some(x=>x!==t&&x.llega<=t.llega&&x.andar<=t.andar&&x.sale>=t.sale&&(x.llega<t.llega||x.andar<t.andar||x.sale>t.sale||tra.indexOf(x)<tra.indexOf(t))));
 const pr=(p,q)=>p.llega-q.llega||p.trans-q.trans||q.sale-p.sale,an=(p,q)=>coste(p)-coste(q)||pr(p,q);let vs;
 if(modo==='andar')vs=[...dir,...tra].sort(an);
 else{tra=tra.sort(pr).slice(0,5);vs=modo==='directa'?[...dir.sort(pr),...tra]:[...dir,...tra].sort(pr)}
 return{pie,metros:Math.round(mp),viajes:vs,to:tl||a.t,td:z.t}}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const hora=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
G.Motor={pasa,tarde,Red,dec,min,apie,paso:v=>PASO=v,dist,andar,madrid,suma,dsem,especial,servicios,tipoDia,salidas,cercanas,proximos,viajes,vecinas,MARGEN,hora,norm};
})(typeof window==='undefined'?globalThis:window);

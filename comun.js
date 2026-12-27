// Lo que comparten la web y la app de iPhone: colores, sentidos, avisos y agrupaciones. Sin red y sin DOM.
(function(G){
const M=G.Motor;
const COL={1:'#c62828',2:'#1565c0',3:'#2e7d32',4:'#6a1b9a',5:'#b34700',6:'#00707a',7:'#ad1457',8:'#596300',9:'#5d4037',10:'#283593',11:'#0b6e4f',12:'#455a64',13:'#7a4b00','14A':'#37304f','14B':'#3a4a00',16:'#9c2700'},col=l=>COL[l]||'#333333';
const CENTRO=new Set(['15','16','17','18','19','20','44','45','46','47','48','228','549','691']);
// sitios conocidos por los que pasa después de la parada i
function hitos(D,r,i,n=3){const o=[],no=new Set([r.d.replace(/ \(.*/,''),(D.hito[r.p[i][0]]||'')]);for(let k=i+1;k<r.p.length-1&&o.length<n;k++){const h=D.hito[r.p[k][0]];if(h&&!no.has(h)&&!r.d.startsWith(h)){no.add(h);o.push(h)}}return o.join(', ')}
// '' si es del centro o mezcla sentidos; 'al' si todos van al centro; 'del' si todos salen de él
function sentido(D,id){if(CENTRO.has(id))return'';let c=0,s=0,n=0;for(const r of D.rec)r.p.forEach((p,i)=>{if(p[0]!==id||i===r.p.length-1)return;n++;const va=r.p.slice(i+1).some(x=>CENTRO.has(x[0])),ve=r.p.slice(0,i).some(x=>CENTRO.has(x[0]));if(va&&!ve)c++;else if(ve&&!va)s++});
 return n&&c===n?'al':n&&s===n?'del':''}
// avisos de una línea que tocan el día f
const avisosLinea=(D,l,f)=>(D.avisos[l]||[]).filter(x=>!/31 de diciembre/.test(x[1])||f.slice(5)==='12-31');
// avisos generales del día: [título, texto, lleva enlace]
function avisosDia(D,a){const h=[],n=M.especial(a.f)||a.m<480&&M.especial(M.suma(a.f,-1));
 if(n)h.push(['Hoy el horario es especial.','El 24, 25 y 31 de diciembre y el 1 de enero estas horas pueden no cumplirse.',true]);
 if(a.f.slice(5)==='12-31'){const l=Object.keys(D.avisos).filter(k=>D.avisos[k].some(x=>/fin de año/.test(x[0]))).sort((a,b)=>parseInt(a)-parseInt(b));h.push(['Fiesta de fin de año.',`Desde las 18:00 cambian su recorrido las líneas ${l.join(', ')}.`,false]);D.gen.slice(1).forEach(x=>h.push([x[0]+'.',x[1],false]))}
 if(!n&&M.especial(M.suma(a.f,1)))h.push(['','Mañana el horario es especial.',false]);if(a.f>D.festHasta)h.push(['','Los festivos de este año no están cargados. En un festivo verás el horario de laborable.',false]);
 return h}
// recorrido más completo de una línea en un sentido
const base=(D,l,s)=>D.rec.filter(r=>r.l===l&&r.s===s).reduce((a,b)=>b.p.length>a.p.length?b:a);
// próximas salidas de cabecera: son las publicadas, no una estimación
function proxS(D,l,a){const g=new Map;for(const[f,m]of[[M.suma(a.f,-1),a.m+1440],[a.f,a.m]]){const ks=M.servicios(D,f);for(const r of D.rec)if(r.l===l)for(const k of ks)for(const t of r.h[k]||[])if(t>=m){const d=t-m;if(!g.has(r.o)||g.get(r.o)>d)g.set(r.o,d)}}
 const x=[...g].sort((p,q)=>p[1]-q[1]).slice(0,2);return x.length?'Sale '+x.map(([o,d])=>`${M.hora(a.m+d)} de ${o.replace(/ \(.*/,'')}`).join(', '):'Hoy no hay más salidas'}
const grupos12=D=>{if(D._12)return D._12;const g=new Map;for(const r of D.rec)if(r.l==='12'){const k=r.o+'>'+r.d;g.has(k)?g.get(k).push(r):g.set(k,[r])}return D._12=[...g.values()].map(x=>x.sort((a,b)=>b.p.length-a.p.length))};
const bon=s=>s.toLowerCase().replace(/(^|[\s(–.-])([a-zñáéíóú])/g,(a,b,c)=>b+c.toUpperCase()).replace(/\b(Do|Da|De|Dos|Das|E|A|O)\b/g,(x,_,i)=>i?x.toLowerCase():x);
const populares=D=>[...['47','11','84','20'].map(id=>({n:D.paradas[id][0],la:D.paradas[id][1],lo:D.paradas[id][2]})),...['Xardíns das Burgas','Praza Maior','Campus Universitario de Ourense','Termas de Outariz'].flatMap(n=>D.lugares.filter(x=>x[0]===n).slice(-1)).map(([n,la,lo])=>({n,la,lo}))];
// Paradas de un recorrido, de la i a la j, puestas sobre su trazo como en un plano de metro. Si el trazo queda a más de 30 m, se deja la posición real.
const enTrazo=(D,r,k,g)=>{const p=D.paradas[r.p[k][0]],q=r.x[k]!=null&&g[r.x[k]];return q&&M.dist(p[1],p[2],q[0],q[1])<=30?[q[0],q[1]]:[p[1],p[2]]};
function estaciones(D,r,i=0,j=r.p.length-1){const g=M.dec(r.g),o=[];for(let k=i;k<=j;k++){const id=r.p[k][0];if(id&&D.paradas[id])o.push({k,id,n:D.paradas[id][0],p:enTrazo(D,r,k,g)})}return o}
// Paradas del mapa de todas las líneas: una vez cada una, con cuántas líneas pasan por ella
function plano(D){if(D._pl)return D._pl;const n={},o=new Map;for(const r of D.rec)for(const p of r.p)if(p[0])(n[p[0]]??=new Set).add(r.l);
 for(const l of Object.keys(D.nom))if(l!=='12')for(const e of estaciones(D,base(D,l,'ida')))if(!o.has(e.id))o.set(e.id,{id:e.id,n:e.n,p:e.p,ls:n[e.id].size});return D._pl=[...o.values()]}
G.Comun={estaciones,plano,COL,col,CENTRO,hitos,sentido,avisosLinea,avisosDia,base,proxS,grupos12,bon,populares};
})(typeof window==='undefined'?globalThis:window);

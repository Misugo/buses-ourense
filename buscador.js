// Buscador común de la web y la app de iPhone. Primero mira en los datos guardados; con conexión, suma lo que
// encuentren CartoCiudad (portales oficiales) y Photon (OpenStreetMap). Aquí no se hace ninguna petición:
// peticiones() dice qué pedir y leer() entiende la respuesta. Solo viaja el texto escrito, nunca la ubicación.
(function(G){
const M=G.Motor,CAJA=[42.25,-8.05,42.44,-7.75],dentro=(a,b)=>a>=CAJA[0]&&a<=CAJA[2]&&b>=CAJA[1]&&b<=CAJA[3];
const norm=s=>s.replace(/\b(\p{L})\.\s?(?=\p{L}\b)/gu,'$1').normalize('NFD').replace(/[\u0300-\u036f'’‘`´]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const VAC=new Set('rua calle c de do da dos das del la el os as o a e y en avenida avda avd av praza plaza pza parque travesia estrada carretera r numero num n'.split(' '));
// tipo de OpenStreetMap: [cómo se enseña, otras formas de pedirlo]
const T={};`restaurant|Restaurante|comer cenar comida restaurantes
fast_food|Comida rápida|comer hamburguesa hamburgueseria pizza pizzeria kebab restaurante
cafe|Cafetería|cafe desayunar cafeterias
bar|Bar|bares tapas vinos cerveza
pub|Pub|copas bar
nightclub|Discoteca|discotecas copas
pharmacy|Farmacia|farmacias medicinas
hospital|Hospital|urgencias medico residencia
clinic|Centro médico|clinica medico ambulatorio salud centro de salud
doctors|Médico|clinica consulta doctor
dentist|Dentista|clinica dental
physiotherapist|Fisioterapeuta|fisio
veterinary|Veterinario|clinica animales
optician|Óptica|gafas
bank|Banco|cajero caja bancos
atm|Cajero|banco
post_office|Correos|oficina de correos paquetes
police|Policía|comisaria guardia civil
townhall|Concello|ayuntamiento
courthouse|Juzgado|juzgados tribunal
government|Oficina pública|administracion xunta
school|Colegio|instituto escuela cole ceip ies
kindergarten|Escuela infantil|guarderia
childcare|Guardería|escuela infantil
university|Universidad|facultad campus
music_school|Escuela de música|conservatorio
library|Biblioteca|bibliotecas estudiar
place_of_worship|Iglesia|igrexa misa parroquia capilla
grave_yard|Cementerio|cemiterio tanatorio
funeral_directors|Tanatorio|funeraria
community_centre|Centro social|centro civico asociacion
social_facility|Centro social|residencia mayores ancianos
theatre|Teatro|auditorio
cinema|Cine|cines peliculas
museum|Museo|museos exposicion
artwork|Escultura|monumento
attraction|Monumento|visitar turismo
viewpoint|Mirador|vistas
public_bath|Termas|baños aguas termales spa
marketplace|Mercado|plaza de abastos
supermarket|Supermercado|super compra alimentacion supermercados
convenience|Alimentación|supermercado tienda ultramarinos
greengrocer|Frutería|fruta
butcher|Carnicería|carne
seafood|Pescadería|pescado
bakery|Panadería|pan pasteleria
clothes|Ropa|tienda de ropa moda
shoes|Zapatería|zapatos
hairdresser|Peluquería|barberia peluqueria
books|Librería|libros papeleria
furniture|Muebles|tienda de muebles
hardware|Ferretería|herramientas
doityourself|Bricolaje|ferreteria
variety_store|Bazar|chino tienda
tobacco|Estanco|tabaco
laundry|Lavandería|tintoreria
florist|Floristería|flores
mall|Centro comercial|tiendas
department_store|Grandes almacenes|tiendas
computer|Informática|ordenadores
electronics|Electrónica|electrodomesticos
mobile_phone|Telefonía|moviles
sports|Deportes|tienda
bicycle|Bicicletas|bici
car_repair|Taller|mecanico coche
car|Concesionario|coches
car_rental|Alquiler de coches|coche
car_wash|Lavado de coches|coche
fuel|Gasolinera|gasolina
parking|Aparcamiento|parking aparcar
hotel|Hotel|dormir alojamiento hoteles
hostel|Albergue|dormir hostal alojamiento
guest_house|Pensión|dormir hostal hotel alojamiento
motel|Hotel|dormir alojamiento
park|Parque|parques xardin jardin
garden|Jardín|xardin parque
playground|Parque infantil|niños columpios
sports_centre|Polideportivo|deporte pabellon gimnasio piscina
sports_hall|Pabellón|deporte polideportivo
fitness_centre|Gimnasio|gym deporte
swimming_pool|Piscina|nadar
pitch|Pista deportiva|campo futbol
stadium|Estadio|futbol
lawyer|Abogado|
insurance|Seguros|
estate_agent|Inmobiliaria|pisos
driving_school|Autoescuela|carnet`.split('\n').forEach(x=>{const[k,n,s]=x.split('|');T[k]=[n,norm(n+' '+s).split(' ').filter(y=>y.length>2)]});
const SHOP='Tienda',nomTipo=k=>k==='c'?'Calle':!k?'':T[k]?T[k][0]:'';
// ¿una errata? distancia de edición con intercambio de letras, hasta max
function errata(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;let p=[],q=Array.from({length:b.length+1},(_,i)=>i),pp;for(let i=1;i<=a.length;i++){pp=p;p=q;q=[i];for(let j=1;j<=b.length;j++){q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])q[j]=Math.min(q[j],pp[j-2]+1)}}return q[b.length]}
const parecida=(z,y)=>{if(z.length<5)return false;const m=z.length>=9?2:1;return errata(z,y,m)<=m||y.length>z.length&&errata(z,y.slice(0,z.length),m)<=m};
// parada más próxima, para situar un negocio sin dirección
function junto(D,la,lo){let r=null,d=300;for(const id in D.paradas){const p=D.paradas[id];if(Math.abs(p[1]-la)>.003)continue;const x=M.dist(la,lo,p[1],p[2]);if(x<d){d=x;r=p[0]}}return r}
const ficha=(n,la,lo,c='',dir='',mas={})=>{const k=norm(n),t=k.split(' ');return{n,la,lo,c,dir,k,t,s:t.filter(y=>!VAC.has(y)),j:k.replace(/ /g,''),z:norm(dir).split(' ').filter(y=>y&&!VAC.has(y)),...mas}};
function indice(D){if(D._i)return D._i;const o=D.lugares.map(x=>ficha(x[0],x[1],x[2],x[3],x[4]||'')),v=new Set;for(const p of Object.values(D.paradas)){const t=norm(p[0]);if(v.has(t))continue;v.add(t);o.push(ficha(p[0],p[1],p[2],'','',{parada:true}))}
 for(const x of o)if(x.c&&x.c!=='c'){x.jun=junto(D,x.la,x.lo);if(x.jun)x.z=x.z.concat(norm(x.jun).split(' ').filter(y=>!VAC.has(y)))}
 return D._i=o}
function consulta(q){const n=norm(q),w=n.split(' ').filter(Boolean),k=w.filter(x=>!VAC.has(x)),u=k.length?k:w;
 // si todo lo escrito nombra un tipo de sitio («farmacia», «super»), interesa el más cercano
 const tipos=new Set(Object.keys(T).filter(t=>u.length&&u.every(z=>z.length>3&&T[t][1].some(y=>y.startsWith(z)))));
 return{n,w,u,j:n.replace(/ /g,''),tipos}}
const lejos=(x,o)=>o?M.dist(o[0],o[1],x.la,x.lo)/1000:0;
// menor es mejor; null si no tiene que ver
function puntua(x,Q,o,flojo){const km=lejos(x,o);if(Q.tipos.has(x.c))return .1+(o?Math.min(8,km):norm(nomTipo(x.c)).startsWith(Q.u[0])?0:.5);
 let c=0,nom=0,no=0;for(const z of Q.u){if(x.t.some(y=>y.startsWith(z))){nom++;if(!x.t.includes(z))c+=.35}else if(x.c&&T[x.c]&&z.length>2&&T[x.c][1].some(y=>z.length>3?y.startsWith(z):y===z))c+=.4;else if(x.z.some(y=>y.startsWith(z)))c+=.7;else if(x.t.some(y=>parecida(z,y))){c+=1.6;nom++}else no++}
 // «flojo»: se perdona una palabra que no aparece, solo si no hubo nada mejor
 if(no&&flojo&&no===1&&nom&&Q.u.length>1){c+=3;no=0}
 if(no){if(Q.j.length>3&&(x.j.startsWith(Q.j)||x.s.join('').startsWith(Q.u.join(''))&&Q.u.join('').length>3))c=.3,nom=x.s.length;else return null}
 // al pedir un tipo de sitio, lo que solo se parece en el nombre va detrás
 if(Q.tipos.size&&!x.parada)c+=x.t.includes(Q.u[0])?1:4;
 if(!nom)return null;c+=Math.max(0,x.s.length-nom)*(x.c&&x.c!=='c'?.5:1)+(x.parada?.6:0);if(!x.s[0]?.startsWith(Q.u[0]))c+=.8;if(Q.w.length!==Q.u.length&&!x.k.startsWith(Q.w[0].slice(0,4)))c+=.3;
 return c+Math.min(1.2,km*.15)}
// «Rúa do Paseo 10», «progreso, 30 b»
function numero(q){const m=q.trim().match(/^(.*[^\d\s,].*?)[\s,]+(?:n[º°o.]*\s*|num\w*\.?\s*)?(\d{1,4})\s*([a-zA-Z])?$/);return m&&norm(m[1]).split(' ').some(x=>x.length>2&&!VAC.has(x))?{calle:m[1].trim().replace(/,$/,''),num:+m[2],let:(m[3]||'').toUpperCase()}:null}
const mismaCalle=(a,u)=>{const t=norm(a).split(' ');return u.every(z=>t.some(y=>y.startsWith(z)||parecida(z,y)))};
const CLASE={rua:'r',calle:'r',c:'r',r:'r',avenida:'a',avda:'a',avd:'a',av:'a',praza:'p',plaza:'p',pza:'p',estrada:'e',carretera:'e',travesia:'t'},clase=s=>CLASE[norm(s).split(' ')[0]];
// de varios portales, el pedido; si no consta, el más cercano en número, diciéndolo
function elige(ps,N,max=20){let r=null;for(const p of ps){const d=Math.abs(p.num-N.num),c=d*2+(d&&p.num%2!==N.num%2?3:0)+((p.let||'')!==N.let?.5:0);if(!r||c<r.c)r={...p,c}}if(!r||Math.abs(r.num-N.num)>max)return null;
 return{n:`${r.calle}, ${r.num}${r.let?' '+r.let:''}`,la:r.la,lo:r.lo,exacto:r.num===N.num,s:r.num===N.num?(N.let&&r.let!==N.let?`No consta el ${N.num} ${N.let}`:'Portal'):`No consta el ${N.num}; este es el más cercano`}}
const parte=h=>{const m=String(h).match(/^(\d+)\s*([a-zA-Z])?/);return m&&{num:+m[1],let:(m[2]||'').toUpperCase()}};
function portalLocal(D,N){const Q=consulta(N.calle),k=clase(N.calle),v=[],sobra=c=>norm(c).split(' ').filter(y=>!VAC.has(y)).length,cs=Object.keys(D.portales||{}).filter(c=>mismaCalle(c,Q.u)&&(!k||!clase(c)||clase(c)===k)),mn=Math.min(...cs.map(sobra));for(const c of cs)if(sobra(c)===mn)for(const[h,la,lo]of D.portales[c]){const p=parte(h);if(p)v.push({...p,calle:c,la,lo})}const r=elige(v,N,6);if(r&&!r.exacto)r.s=`El ${N.num} no está guardado; este es el más cercano`;return r}
const salida=(D,x,o)=>{const e={n:x.n,la:x.la,lo:x.lo};if(x.parada)e.parada=true;const j=x.dir?'':x.jun!==undefined?x.jun:x.c&&x.c!=='c'?junto(D,x.la,x.lo):'',s=x.sub||[x.parada?'Parada':x.c==='c'&&!clase(x.n)&&!/^(Paseo|Camiño|Camino|Ronda|Ponte|Calella|Costa)/i.test(x.n)?'':nomTipo(x.c),x.dir||(j?'junto a la parada '+j:'')].filter(Boolean).join(', ');if(s)e.s=s[0].toUpperCase()+s.slice(1);if(o)e.m=Math.round(lejos(x,o)*1000);return e};
function ordena(D,xs,o,n){const r=[];xs.sort((a,b)=>a.p-b.p||a.n.localeCompare(b.n));for(const x of xs){if(r.length>=n)break;const q=x.s.join(' ');
  if(!r.some(y=>{const d=M.dist(x.la,x.lo,y.la,y.lo),a=y.s.join(' '),ng=x.c&&x.c!=='c'&&y.c&&y.c!=='c';return ng?d<120&&(a===q||a.includes(q)||q.includes(a)):a===q&&d<450}))r.push(x)}return r.map(x=>salida(D,x,o))}
const pasa=(D,Q,o,f)=>indice(D).map(x=>{const p=puntua(x,Q,o,f);return p===null?null:{...x,p}}).filter(Boolean),candidatos=(D,Q,o)=>{const r=pasa(D,Q,o);return r.length?r:pasa(D,Q,o,true)};
/** Búsqueda en los datos guardados. o = [lat, lon] desde donde se mide, opcional. */
function buscar(D,q,o){if(norm(q).length<2)return[];return mezcla(D,q,o,[])}
/** Junta lo guardado con lo encontrado en internet (la lista que devuelven leer() y Apple). */
function mezcla(D,q,o,red){const Q=consulta(q),N=numero(q),cab=[];let xs;
 if(N){const C=consulta(N.calle),ps=red.filter(x=>x.portal&&dentro(x.la,x.lo)&&mismaCalle(x.calle,C.u)),l=portalLocal(D,N),w=ps.length?elige(ps,N):null,p=w&&(w.exacto||!l?.exacto)?w:l;if(p)cab.push({n:p.n,la:p.la,lo:p.lo,s:p.s,...(o?{m:Math.round(lejos(p,o)*1000)}:{})});
  if(p?.exacto)xs=candidatos(D,C,o).filter(x=>x.c==='c'&&x.p<2);else{xs=pasa(D,Q,o);xs=xs.concat(candidatos(D,C,o).filter(x=>x.c==='c').map(x=>({...x,p:x.p+1,sub:p?'Calle':'Calle, sin el número exacto'})))}}
 else xs=candidatos(D,Q,o);
 red.filter(x=>!x.portal&&dentro(x.la,x.lo)).forEach((x,i)=>{const f=ficha(x.n,x.la,x.lo,x.c||'',x.dir||''),p=puntua(f,Q,o);if(p!==null||x.listo)xs.push({...f,p:p===null?3+i*.1:p+.05})});
 return cab.concat(ordena(D,xs,o,Q.tipos.size?15:12))}
/** Lista definitiva al llegar internet: lo que ya se veía no se mueve; lo nuevo va detrás. Con número de portal se rehace entera. */
function suma(D,q,o,red){const t=mezcla(D,q,o,red);if(numero(q))return t;const a=buscar(D,q,o);return a.concat(t.filter(x=>!a.some(y=>mismo(x,y))).slice(0,8))}
/** Qué preguntar en internet: un solo servicio por búsqueda, según lleve o no número de portal. */
function peticiones(q){const n=norm(q);if(n.length<3)return[];const N=numero(q),e=encodeURIComponent;
 if(N)return[{id:'carto',url:`https://www.cartociudad.es/geocoder/api/geocoder/candidates?limit=10&q=${e(`${N.calle} ${N.num}${N.let?' '+N.let:''}, Ourense`)}`}];
 return[{id:'photon',url:`https://photon.komoot.io/api?limit=12&bbox=${CAJA[1]},${CAJA[0]},${CAJA[3]},${CAJA[2]}&q=${e(q.trim())}`}]}
const VIA={RUA:'Rúa',CALLE:'Rúa',AVENIDA:'Avenida',PLAZA:'Praza',PRAZA:'Praza',TRAVESIA:'Travesía',CARRETERA:'Estrada',ESTRADA:'Estrada',CAMINO:'Camiño',PASEO:'Paseo'};
// «PASEO DO» o «SANTIAGO (DE)» → el nombre con tildes que ya conocemos, o en su orden natural
function nombreVia(D,via,t){t=t.replace(/[()]/g,' ').trim();const s=norm(t).split(' ').filter(y=>!VAC.has(y)).sort().join(' '),v=VIA[via]||'',c=D.lugares.filter(x=>x[3]==='c'&&norm(x[0]).split(' ').filter(y=>!VAC.has(y)).sort().join(' ')===s);
 const k=c.find(x=>v&&norm(x[0]).startsWith(norm(v)))||c[0];if(k)return k[0];const m=t.match(/^(.*\S)\s+(DO|DA|DOS|DAS|DE|DEL|DE LA|O|A)$/i);return[v,G.Comun?G.Comun.bon('x '+(m?m[2]+' '+m[1]:t)).slice(2):t].filter(Boolean).join(' ')}
/** Entiende la respuesta de cada servicio. Si no se entiende, lista vacía. */
function leer(D,id,q,texto){try{const j=JSON.parse(texto);
 if(id==='carto'){const N=numero(q);if(!N)return[];const u=consulta(N.calle).u;return j.filter(x=>x.type==='portal'&&x.portalNumber&&dentro(x.lat,x.lng)&&mismaCalle(x.address,u)).map(x=>{const b=x.address.split(',')[0].replace(new RegExp('^'+(x.tip_via||'')+'\\s+'),'').replace(/\s+\d+(\s*\S{1,3})?$/,'');return{portal:true,num:x.portalNumber,let:/^[A-Z]$/i.test(x.extension||'')?x.extension.toUpperCase():'',calle:nombreVia(D,x.tip_via,b),la:x.lat,lo:x.lng}})}
 if(id==='photon')return j.features.map(f=>{const p=f.properties,[lo,la]=f.geometry.coordinates,calle=[p.street,p.housenumber].filter(Boolean).join(' ');if(!p.name&&!p.street||p.osm_value==='bus_stop'||p.osm_value==='service'||p.osm_key==='boundary')return null;return{n:p.name||[p.street,p.housenumber].filter(Boolean).join(', '),la,lo,c:p.osm_key==='highway'?'c':T[p.osm_value]?p.osm_value:'',dir:p.name?calle:''}}).filter(x=>x&&dentro(x.la,x.lo))}catch{}return[]}
const mismo=(a,b)=>a.n===b.n&&M.dist(a.la,a.lo,b.la,b.lo)<60;
G.Buscador={buscar,mezcla,suma,peticiones,leer,numero,mismo,dentro};
})(typeof window==='undefined'?globalThis:window);

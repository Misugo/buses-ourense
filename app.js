const M=Motor,$=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let D,tab='cerca',gps=null,gpsErr='',fijo=null,origen=null,destino=null,abierta=null,editaT=false,buscando=null,nCerca=8;
let F={p:[],d:[]};try{F=JSON.parse(localStorage.fav)||F}catch{}
const guarda=()=>{try{localStorage.fav=JSON.stringify(F)}catch{}};
const ahora=()=>fijo||M.madrid();
const bonito=s=>s.toLowerCase().replace(/(^|[\s(–.-])([a-zñáéíóú])/g,(a,b,c)=>b+c.toUpperCase()).replace(/\b(Xxiii|I\.e\.s|Vi)\b/gi,x=>x.toUpperCase());
const desde=()=>origen||gps&&{n:'Mi ubicación',la:gps[0],lo:gps[1]};
const km=m=>m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(1).replace('.',',')+' km';
const cuando=(t,m)=>{const x=t-m;return x<1?'ahora':x<60?`en ${x} min`:t>=1440&&m<1440&&x>=360?'mañana':`en ${x/60|0} h ${x%60} min`};
function avisos(){const a=ahora(),h=[],n=M.especial(a.f)||(a.m<480&&M.especial(M.suma(a.f,-1)));
 if(n)h.push(`<b>Horario especial.</b> El 24, 25 y 31 de diciembre y el 1 de enero los buses no siguen el horario normal. Las horas de abajo pueden no cumplirse: <a href="${D.url}" target="_blank" rel="noopener noreferrer">consulta los avisos de Avanza</a>.`);
 if(a.f.slice(5)==='12-31'){const l=Object.keys(D.avisos).filter(k=>D.avisos[k].some(x=>/fin de año/.test(x[0])));h.push(`<b>Fiesta de fin de año.</b> Recorrido alternativo desde las 18:00 en las líneas ${l.sort((a,b)=>parseInt(a)-parseInt(b)).join(', ')}.`)}
 if(a.f.slice(5)==='12-31')D.gen.slice(1).forEach(x=>h.push(`<b>${esc(x[0])}.</b> ${esc(x[1])}`));
 if(!n&&M.especial(M.suma(a.f,1)))h.push('Mañana hay horario especial de Navidad.');
 if(a.f>D.festHasta)h.push('Los festivos de este año no están cargados: en un festivo verás el horario de laborable.');
 return h.map(x=>`<div class="aviso" role="status">${x}</div>`).join('')}
const avisoLinea=(l,f)=>(D.avisos[l]||[]).filter(x=>!/31 de diciembre/.test(x[1])||f.slice(5)==='12-31').map(x=>`<small>⚠︎ ${esc(x[0])}</small>`).join('');
function filaBus(b,m,f){return`<div class="f"><span class="l">${b.l}</span><span class="d">hacia ${esc(bonito(b.dest))}${b.nota?`<small>${esc(b.nota)}</small>`:''}${b.duda?'<small>Ubicación de parada dudosa</small>':''}${avisoLinea(b.l,f)}</span><span class="h"><b>${M.hora(b.t)}</b><small>aprox. · ${cuando(b.t,m)}</small></span></div>`}
function bloque(p,walk,full){const a=ahora(),x=M.proximos(D,p.id,a.f,a.m,full?1440:180).slice(0,full?40:4),f=F.p.includes(p.id);
 return`<section class="bl"><div class="cab"><button class="n" data-abre="${p.id}" aria-expanded="${!!full}"><b>${esc(p.n)}</b><span class="s">${walk?`${M.andar(p.d)} min a pie · ${km(p.d*1.3)}`:full?'Ver menos':'Ver todas las salidas'}</span></button><button class="fav" data-favp="${p.id}" aria-pressed="${f}" aria-label="${f?'Quitar de':'Añadir a'} favoritos">${f?'★':'☆'}</button></div>${x.map(b=>filaBus(b,a.m,a.f)).join('')||`<p class="s" style="padding:0 12px">Sin buses en las próximas ${full?24:3} horas.</p>`}</section>`}
function pideUb(){return`<p>${gpsErr?esc(gpsErr):'Activa la ubicación para ver tus paradas. Se usa solo en este móvil y no se envía a ningún sitio.'}</p><div class="fila"><button class="b" data-gps>Usar mi ubicación</button><button class="b2" data-t="ir">Escribir una calle</button></div>`}
function vCerca(){const o=desde();if(!o)return pideUb();const a=ahora();let c=M.cercanas(D,o.la,o.lo,2500);
 if(!c.length)return`<p>No hay paradas a menos de 2,5 km de ${esc(o.n)}.</p><div class="fila"><button class="b" data-gps>Actualizar ubicación</button><button class="b2" data-t="ir">Escribir una calle</button></div>`;
 c=c.filter(p=>M.proximos(D,p.id,a.f,a.m,1440).length);
 return`<div class="fila" style="align-items:center;justify-content:space-between"><span class="s">Desde ${esc(o.n)}</span><button class="b2" data-gps>Actualizar ubicación</button></div>`+c.slice(0,nCerca).map(p=>bloque(p,true,abierta===p.id)).join('')+(c.length>nCerca?'<button class="b2" data-mas>Ver más paradas</button>':'')}
function vIr(){const o=desde(),a=ahora();let h=`<label for="qo">Desde</label><input class="campo" id="qo" autocomplete="off" placeholder="Mi ubicación o una calle" value="${esc(o?o.n:'')}"><div id="ro"></div>${origen||!gps?'<div class="fila" style="margin-top:0"><button class="b2" data-gps>Usar mi ubicación</button></div>':''}<label for="qd">¿A dónde vas?</label><input class="campo" id="qd" autocomplete="off" placeholder="Calle, parada o lugar" value="${esc(destino?destino.n:'')}"><div id="rd"></div>`;
 if(gpsErr&&!o)h+=`<p class="s">${esc(gpsErr)}</p>`;
 if(!o||!destino)return h+(F.d.length&&!destino?'<h2>Destinos favoritos</h2>'+favD():'<p class="s">Solo buses directos, sin transbordos.</p>');
 const r=M.rutas(D,[o.la,o.lo],[destino.la,destino.lo],a.f,a.m),f=F.d.some(x=>x.n===destino.n&&x.la===destino.la),lp=a.m+r.pie,g=r.buses[0];
 h+=`<div class="fila"><button class="b2" data-favd>${f?'★ Quitar destino favorito':'☆ Guardar destino'}</button></div><div class="pie">Andando: ${r.pie} min (${km(r.metros)}), llegas a las ${M.hora(lp)} aprox.${g?`<br><span class="s">${g.llega<lp?`El primer bus llega ${lp-g.llega} min antes.`:g.llega===lp?'El primer bus llega a la vez.':`Andando llegas ${g.llega-lp} min antes que en bus.`}</span>`:''}</div>`;
 if(!g)return h+'<p>No hay buses directos en las próximas 4 horas entre paradas a menos de 900 m a pie. Puede haber opciones con transbordo, que esta app no calcula.</p>';
 return h+'<h2>Buses directos, por hora de llegada</h2>'+r.buses.slice(0,8).map(b=>{const A=b.r.p[b.i],B=b.r.p[b.j],df=b.llega-lp;
 return`<section class="bl"><div class="f"><span class="l">${b.l}</span><span class="d">hacia ${esc(bonito(b.r.p[b.r.p.length-1][1]))}<small>${df<0?-df+' min menos que andando':df?df+' min más que andando':'igual que andando'}</small></span><span class="h"><b>${M.hora(b.llega)}</b><small>llegada aprox.</small></span></div><div class="pasos"><p>Sal a las <b>${M.hora(b.sale)}</b> (${cuando(b.sale,a.m)}) · ${b.wa} min a pie</p><p>Sube en ${esc(D.paradas[A[0]][0])}: <b>${M.hora(b.sube)}</b> aprox.</p><p>Baja en ${esc(D.paradas[B[0]][0])}: <b>${M.hora(b.baja)}</b> aprox. · ${b.wb} min a pie</p>${b.nota?`<p class="s">${esc(b.nota)}</p>`:''}${b.duda?'<p class="s">La ubicación de alguna de estas paradas es dudosa.</p>':''}<p class="s">${avisoLinea(b.l,a.f)}</p></div></section>`}).join('')+'<p class="s">Llega con unos minutos de margen: el paso por cada parada es una estimación.</p>'}
const favD=()=>'<div class="bl">'+F.d.map((x,i)=>`<button class="op" data-dest="${i}">${esc(x.n)}</button>`).join('')+'</div>';
function vFav(){return(F.d.length?'<h2>Destinos</h2>'+favD():'')+(F.p.length?'<h2>Paradas</h2>'+F.p.filter(i=>D.paradas[i]).map(i=>{const p=D.paradas[i];return bloque({id:i,n:p[0]},false,abierta===i)}).join(''):'')||'<p>Todavía no tienes favoritos. Toca la estrella de una parada o guarda un destino.</p>'}
function pinta(){if(!D)return;const a=ahora(),ds=['dom','lun','mar','mié','jue','vie','sáb'][M.dsem(a.f)];$('#cuando').textContent=`${ds} ${+a.f.slice(8)}/${+a.f.slice(5,7)} · ${M.hora(a.m)}${fijo?' ✎':''}`;
 document.querySelectorAll('nav button').forEach(b=>b.dataset.t===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 $('#m').innerHTML=(editaT?`<section class="bl" style="padding:12px"><label for="fe">Fecha</label><input class="campo" type="date" id="fe" value="${a.f}"><label for="ho">Hora</label><input class="campo" type="time" id="ho" value="${M.hora(a.m)}"><div class="fila"><button class="b" data-pon>Consultar</button><button class="b2" data-ahora>Usar la hora actual</button></div></section>`:'')+avisos()+(tab==='cerca'?vCerca():tab==='ir'?vIr():vFav())+`<details><summary>Sobre los datos</summary><p class="s">Hoy se aplica el horario de ${M.tipoDia(D,a.f)}. Horarios de Avanza consultados el ${D.v.split('-').reverse().join('/')}: la web solo publica salidas de cabecera, y el paso por cada parada se estima por distancia a ${String(D.kmh).replace('.',',')} km/h de media, ajustado por línea. No hay datos en tiempo real. App no oficial.</p><p class="s">Tu ubicación no sale del móvil. Los horarios funcionan sin conexión.</p><p class="s">Posiciones: GTFS de Avanza y © colaboradores de OpenStreetMap (ODbL).</p></details>`}
function localiza(){if(!navigator.geolocation){gpsErr='Este navegador no da la ubicación. Escribe una calle.';return pinta()}
 navigator.geolocation.getCurrentPosition(p=>{gps=[p.coords.latitude,p.coords.longitude];gpsErr='';origen=null;if(!buscando)pinta()},e=>{gpsErr=e.code===1?'No hay permiso de ubicación. Actívalo en Ajustes › Privacidad y seguridad › Localización › Safari, o escribe una calle.':'No se ha podido obtener la ubicación. Prueba otra vez o escribe una calle.';if(!buscando)pinta()},{enableHighAccuracy:true,timeout:12000,maximumAge:30000})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='cuando')editaT=!editaT;else if(d.t){tab=d.t;abierta=null;scrollTo(0,0)}else if('gps'in d){buscando=null;b.textContent='Buscando ubicación…';return localiza()}
 else if('mas'in d)nCerca+=8;else if(d.abre)abierta=abierta===d.abre?null:d.abre;
 else if(d.favp){F.p=F.p.includes(d.favp)?F.p.filter(x=>x!==d.favp):[...F.p,d.favp];guarda()}
 else if('favd'in d){const i=F.d.findIndex(x=>x.n===destino.n&&x.la===destino.la);i<0?F.d.push({n:destino.n,la:destino.la,lo:destino.lo}):F.d.splice(i,1);guarda()}
 else if(d.dest){destino=F.d[d.dest];tab='ir';scrollTo(0,0)}
 else if('pon'in d){const f=$('#fe').value,h=$('#ho').value;if(f&&h)fijo={f,m:+h.slice(0,2)*60+ +h.slice(3)};editaT=false}
 else if('ahora'in d){fijo=null;editaT=false}
 else if(d.r){const x=res[+d.r];if(d.c==='qo')origen=x;else destino=x;buscando=null}else return;
 buscando=null;pinta()});
let res=[];
document.addEventListener('focusin',e=>{if(e.target.id==='qo'||e.target.id==='qd'){buscando=e.target.id;e.target.select()}});
document.addEventListener('input',e=>{const c=e.target.id;if(c!=='qo'&&c!=='qd')return;buscando=c;res=M.buscar(D,e.target.value);
 $(c==='qo'?'#ro':'#rd').innerHTML=res.length?'<div class="bl">'+res.map((x,i)=>`<button class="op" data-r="${i}" data-c="${c}">${esc(x.n)}${x.parada?' <span class="s">parada</span>':''}</button>`).join('')+'</div>':e.target.value.length>2?'<p class="s">Sin resultados. Prueba con el nombre en gallego o con una parada.</p>':''});
document.addEventListener('focusout',()=>setTimeout(()=>{if(!['qo','qd'].includes(document.activeElement?.id))buscando=null},400));
setInterval(()=>{if(!fijo&&!buscando&&!editaT&&!document.hidden)pinta()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&D&&!buscando){pinta();if(gps&&!origen)localiza()}});
fetch('data.json').then(r=>r.json()).then(d=>{D=d;pinta();localiza()}).catch(()=>{$('#m').innerHTML='<p>No se han podido cargar los horarios. Abre la app una vez con conexión.</p>'});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

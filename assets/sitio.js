// Precios y botón Comprar: todo sale de config/precios.json (fuente única).
(async()=>{
 const raiz=document.documentElement.dataset.raiz||".";
 const aviso=(t,reintentar)=>{
  const m=document.getElementById("msg-compra");if(!m)return;
  m.hidden=false;m.textContent="";
  m.append(document.createTextNode(t));
  if(reintentar){
    const b=document.createElement("button");
    b.type="button";b.className="btn";b.style.marginLeft="8px";
    b.textContent="Probar de nuevo";
    b.addEventListener("click",()=>{m.hidden=true;const c=document.querySelector("[data-comprar]");if(c)c.click();});
    m.append(b);
  }
  try{m.scrollIntoView({block:"nearest",behavior:"smooth"})}catch(e){}
 };
 const devId=pkg=>{
  const k="ss_dev:"+pkg;
  try{const g=localStorage.getItem(k);if(g&&/^[a-f0-9]{32,64}$/.test(g))return g}catch(e){}
  const b=crypto.getRandomValues(new Uint8Array(16));
  const id=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
  try{localStorage.setItem(k,id)}catch(e){}
  return id;
 };
 let cfg; try{cfg=await (await fetch(raiz+"/config/precios.json",{cache:"no-cache"})).json()}catch(e){
  for(const b of document.querySelectorAll("[data-comprar]")) b.addEventListener("click",ev=>{ev.preventDefault();aviso("No se pudieron cargar los datos de compra. Recargá la página y probá de nuevo.")});
  return;
 }
 const fmt=n=>"$ "+Number(n).toLocaleString("es-AR")+" ARS";
 const fmtShort=n=>"$ "+Number(n).toLocaleString("es-AR");
 const promosLauncher={"launcher-tv":{antes:12999,precio:5999},"launcher-tv-lite":{antes:9999,precio:4999}};
 const promoLauncherHtml=(id)=>{
  const p=promosLauncher[id];
  const old="$"+p.antes.toLocaleString("es-AR");
  return '<strong class="promo-launcher-nuevo" style="color:'+'#ff7849'+'">'+fmt(p.precio)+'</strong> <s class="promo-launcher-antes" style="opacity:.72;font-weight:500;font-size:.85em;margin-left:4px">antes '+old+'</s> <span class="promo-launcher-etiqueta" style="display:inline-block;background:#e84830;color:#fff;font-size:11px;line-height:1.4;font-weight:700;padding:2px 7px;border-radius:8px;vertical-align:middle;margin:2px 0">Promo de lanzamiento hasta el 8 de enero</span>';
 };
 const pintarPrecio=(el,baseARS,live)=>{
  const id=el.dataset.precio;
  const promo=promosLauncher[id];
  if(promo){
   const coincide=live
    ? (live.promo_active&&Number(live.promo_price_ars)===promo.precio&&(!Number(live.price_ars)||Number(live.price_ars)===promo.antes))
    : Number(baseARS)===promo.precio;
   if(coincide){
    el.innerHTML=promoLauncherHtml(id)+' <small>pago único</small>';
    if(el.closest("[data-comprar]"))el.querySelector(".promo-launcher-nuevo").style.color="inherit";
    return;
   }
  }
  const normal=(live&&Number(live.price_ars)>0)?Number(live.price_ars):Number(baseARS);
  if(live&&live.promo_active&&Number(live.promo_price_ars)>0){
   const badge=(live.badge||"OFERTA").replace(/[<>&"]/g,"");
   el.innerHTML='<s style="opacity:.62;font-weight:500;margin-right:6px">'+fmtShort(normal)+'</s><strong style="color:#ff7849">'+fmt(live.promo_price_ars)+'</strong> <span style="display:inline-block;background:#e84830;color:#fff;font-size:11px;font-weight:700;padding:2px 7px;border-radius:99px;vertical-align:middle;margin-left:4px">'+badge+'</span> <small>pago único</small>';
   return;
  }
  el.innerHTML=fmt(normal)+' <small>pago único</small>';
 };
 for(const el of document.querySelectorAll("[data-precio]")){const a=cfg.apps.find(x=>x.id===el.dataset.precio);if(a)pintarPrecio(el,a.precioARS,null)}
 // Configuración en vivo desde el servidor de licencias (precios, promos relámpago y barra de anuncio). Si falla, quedan los precios estáticos.
 (async()=>{
  const srv=(cfg.servidorLicencias||"https://licencias-apps.nachosumo.workers.dev").replace(/\/$/,"");
  const ctl=typeof AbortController!=="undefined"?new AbortController():null;
  const tm=ctl?setTimeout(()=>ctl.abort(),4000):null;
  try{
   const r=await fetch(srv+"/api/site-config",{cache:"no-cache",mode:"cors",signal:ctl?ctl.signal:undefined});
   if(!r.ok)return;
   const sc=await r.json();
   if(sc&&sc.prices){
    for(const el of document.querySelectorAll("[data-precio]")){
     const id=el.dataset.precio;
     const a=cfg.apps.find(x=>x.id===id);
     const live=sc.prices[id];
     if(a&&live)pintarPrecio(el,a.precioARS,live);
    }
   }
   // Botón «Disponible en Google Play»: se muestra sólo si en el panel la app está «En Producción» con link de Play.
   try{
    const pm=location.pathname.match(/\/apps\/([a-z0-9-]+)\.html$/);
    const slug=pm?pm[1]:"";
    const pa=slug&&sc&&sc.play_apps?sc.play_apps[slug]:null;
    if(pa&&pa.status==="production"&&/^https:\/\/play\.google\.com\//i.test(pa.play_url||"")&&!document.getElementById("ss-google-play")){
     const ya=[...document.querySelectorAll('a[href*="play.google.com/store/apps/details"]')].some(a=>a.href===pa.play_url);
     const zona=document.querySelector(".descargas")||document.querySelector(".acciones");
     if(!ya&&zona){
      const w=document.createElement("div");
      w.className="descargas";w.id="ss-google-play";w.style.marginTop="10px";
      const a=document.createElement("a");
      a.className="btn";a.href=pa.play_url;a.target="_blank";a.rel="noopener";
      a.style.cssText="display:inline-flex;align-items:center;gap:10px;background:#01875f;color:#fff;border-color:transparent;font-weight:700";
      a.innerHTML='<svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><path fill="#fff" d="M1 1.6v18.8c0 .5.5.8.9.5l10.3-9.4c.3-.3.3-.7 0-1L1.9 1.1C1.5.8 1 1.1 1 1.6z" opacity=".95"/><path fill="#fff" d="M13.4 9.6l2.9-2.6-12.5-6.3c-.3-.2-.7 0-.6.3l10.2 8.6z" opacity=".8"/><path fill="#fff" d="M13.4 12.4L3.2 21c-.1.3.3.5.6.3l12.5-6.3-2.9-2.6z" opacity=".8"/><path fill="#fff" d="M17.2 7.6l-2.6 2.4-.1.1-.1.9.1.9.1.1 2.6 2.4c1-.6 1-4.2 0-5.8z" opacity=".65"/></svg><span>Disponible en Google Play</span>';
      w.appendChild(a);
      zona.parentNode.insertBefore(w,zona.nextSibling);
     }
    }
   }catch(e){}
   const b=sc&&sc.banner;
   if(b&&b.enabled&&b.text){
    let closed="";try{closed=sessionStorage.getItem("ss_banner_closed")||""}catch(e){}
    if(closed!==b.text&&!document.getElementById("ss-live-banner")){
     const bar=document.createElement("div");
     bar.id="ss-live-banner";
     bar.setAttribute("role","region");
     bar.setAttribute("aria-label","Anuncio");
     const bg=/^#[0-9a-fA-F]{6}$/.test(b.bg||"")?b.bg:"#e84830";
     bar.style.cssText="background:"+bg+";color:#fff;font:600 13.5px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:9px 38px 9px 14px;text-align:center;position:relative;z-index:900;box-shadow:0 2px 10px rgba(0,0,0,.25)";
     if(b.link&&/^(https?:\/\/|#|apps\/[a-z0-9-]+\.html)/i.test(b.link)){
      const a=document.createElement("a");
      a.href=b.link;
      if(/^https?:\/\//i.test(b.link)){a.target="_blank";a.rel="noopener"}
      a.style.cssText="color:#fff;text-decoration:underline;text-underline-offset:3px";
      a.textContent=b.text;
      bar.appendChild(a);
     }else{
      bar.appendChild(document.createTextNode(b.text));
     }
     const x=document.createElement("button");
     x.type="button";x.setAttribute("aria-label","Cerrar anuncio");x.textContent="×";
     x.style.cssText="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,.22);border:0;color:#fff;width:26px;height:26px;border-radius:99px;font-size:18px;line-height:1;cursor:pointer";
     x.addEventListener("click",()=>{bar.remove();try{sessionStorage.setItem("ss_banner_closed",b.text)}catch(e){}});
     bar.appendChild(x);
     document.body.prepend(bar);
    }
   }
  }catch(e){}finally{if(tm)clearTimeout(tm)}
 })();
 for(const el of document.querySelectorAll("[data-descarga]")){const a=cfg.apps.find(x=>x.id===el.dataset.descarga);if(a&&a.descarga){el.href=a.descarga;el.removeAttribute("aria-disabled");if(!el.querySelector(".btn-sub")){const t=(el.querySelector(".btn-txt")?el.querySelector(".btn-txt").textContent:el.textContent).trim()||"⬇ Descargar";el.classList.add("btn-prueba");el.innerHTML='<span class="btn-txt">'+t+'</span><span class="btn-sub">Prueba gratis de 7 días · después comprás si te gusta</span>'}}}
 if(cfg.contacto&&cfg.contacto.email)for(const el of document.querySelectorAll("[data-email]")){el.href="mailto:"+cfg.contacto.email;el.textContent=cfg.contacto.email;el.parentElement.hidden=false}
 if(/gracias\.html$/.test(location.pathname.replace(/\/+$/,""))){
  const q=new URLSearchParams(location.search);
  const ok=/^(approved|success)$/i.test(q.get("status")||"")||/^(approved|success)$/i.test(q.get("collection_status")||"");
  let c=null; try{c=JSON.parse(localStorage.getItem("ss_checkout")||"null")}catch(e){}
  const ext=(q.get("external_reference")||"").split("|");
  const pkg=(c&&c.app)||ext[0]||"";
  const dev=(c&&c.device_id)||(/^[a-f0-9]{32,64}$/.test(ext[1]||"")?ext[1]:"");
  const a=(c&&c.id&&cfg.apps.find(x=>x.id===c.id))||(pkg&&cfg.apps.find(x=>(x.paquetes||[]).includes(pkg)));
  const btn=document.getElementById("descarga-compra");
  if(btn){
   if(a&&a.descarga){btn.href=a.descarga;btn.setAttribute("download","");btn.hidden=false;btn.textContent="⬇ Descargar "+a.nombre}
   else{btn.href="index.html#apps";btn.hidden=false;btn.textContent="⬇ Ir a las apps para descargar";btn.removeAttribute("download")}
  }
  const mostrar=cod=>{
   const p=document.getElementById("codigo-compra");
   if(!p||!cod)return;
   p.hidden=false;p.textContent="";
   p.append("Tu código de compra es ");
   const b=document.createElement("b");b.textContent=cod;p.append(b);
   p.append(". Ingresalo en la app, en «Activar».");
  };
  const srv=(cfg.servidorLicencias||"").replace(/\/$/,"");
  if(pkg&&dev&&srv&&ok){
   let n=0;
   const tick=async()=>{
    n++;
    try{
     const r=await fetch(srv+"/api/licencia",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({app:pkg,device_id:dev})});
     const d=await r.json();
     if(d&&d.encontrada&&d.codigo){clearInterval(t);mostrar(d.codigo);return}
    }catch(e){}
    if(n>=30){
     clearInterval(t);
     const e=document.getElementById("codigo-espera");
     if(e) e.textContent="Todavía no encontramos el código. Tocá «Activar» → «Ya pagué: buscar mi licencia» en la app del equipo donde la vas a usar. Si igual no aparece, escribinos desde Contacto con el mail con el que pagaste y te lo mandamos.";
    }
   };
   const t=setInterval(tick,2000);tick();
  }
 }
 for(const b of document.querySelectorAll("[data-comprar]")){
  b.addEventListener("click",async ev=>{
   ev.preventDefault();
   if(b.dataset.busy)return;
   const a=cfg.apps.find(x=>x.id===b.dataset.comprar);
   if(!(cfg.ventasActivas&&a&&a.venta)){aviso("Esta app todavía no está a la venta. Muy pronto vas a poder probarla y comprarla desde acá.");return}
   const pkgs=a.paquetes||[];
   // data-paquete: apps con versión de celular y de TV separadas (cada una con su propia licencia).
   const elegido=b.dataset.paquete;
   const pkg=(elegido&&pkgs.includes(elegido))?elegido:(pkgs.find(p=>/\.web$/.test(p))||pkgs[0]);
   const srv=(cfg.servidorLicencias||"").replace(/\/$/,"");
   const dev=pkg&&devId(pkg);
   if(!pkg||!srv||!dev){aviso("No se pudo iniciar el pago. Probá de nuevo o comprá desde la app en «Activar».");return}
   b.dataset.busy="1";
   aviso("Abriendo Mercado Pago…");
   try{
    let canal="";
    try{const g=JSON.parse(localStorage.getItem("ss_ref")||"null");if(g&&g.r)canal=g.r}catch(e){}
    try{localStorage.setItem("ss_checkout",JSON.stringify({app:pkg,device_id:dev,id:a.id,t:Date.now()}))}catch(e){}
    const r=await fetch(srv+"/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(canal?{app:pkg,device_id:dev,ref:canal,origen:"web"}:{app:pkg,device_id:dev,origen:"web"})});
    const d=await r.json().catch(()=>({}));
    if(r.ok&&d.init_point){location.href=d.init_point;return}
    aviso(d.mensaje||"No se pudo abrir Mercado Pago. Tocá «Probar de nuevo» o comprá desde la app en «Activar». Si sigue fallando, escribinos desde Contacto.", true);
   }catch(e){aviso("No se pudo abrir Mercado Pago. Revisá la conexión y tocá «Probar de nuevo». Si sigue fallando, escribinos desde Contacto.", true)}
   finally{delete b.dataset.busy}
  });
 }
})();
// Visor de capturas ampliadas (lightbox) — imágenes HD, Esc/flechas/deslizar, accesible
(()=>{const ls=[...document.querySelectorAll("a.lb")];if(!ls.length)return;
 const d=document.createElement("div");d.className="lbx";d.hidden=true;d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label","Captura ampliada");
 d.innerHTML='<img alt=""><button class="x" aria-label="Cerrar">×</button><button class="pv" aria-label="Anterior">‹</button><button class="nx" aria-label="Siguiente">›</button><div class="ct" aria-live="polite"></div>';
 document.body.appendChild(d);const im=d.querySelector("img"),ct=d.querySelector(".ct");let i=0,ant=null,x0=null;
 const ver=n=>{i=(n+ls.length)%ls.length;im.src=ls[i].href;im.alt=ls[i].querySelector("img").alt.replace(" (tocá para ampliar)","");const cp=ls[i].querySelector(".cap");ct.textContent=(cp?cp.textContent+" · ":"")+(i+1)+" / "+ls.length};
 const abrir=n=>{ant=document.activeElement;ver(n);d.hidden=false;document.body.style.overflow="hidden";d.querySelector(".x").focus()};
 const cerrar=()=>{d.hidden=true;im.src="";document.body.style.overflow="";ant&&ant.focus()};
 ls.forEach((a,n)=>a.addEventListener("click",e=>{e.preventDefault();abrir(n)}));
 d.querySelector(".x").onclick=cerrar;d.querySelector(".pv").onclick=()=>ver(i-1);d.querySelector(".nx").onclick=()=>ver(i+1);
 d.addEventListener("click",e=>{if(e.target===d)cerrar()});
 document.addEventListener("keydown",e=>{if(d.hidden)return;if(e.key==="Escape")cerrar();else if(e.key==="ArrowLeft")ver(i-1);else if(e.key==="ArrowRight")ver(i+1);
  else if(e.key==="Tab"){const b=[...d.querySelectorAll("button")],k=b.indexOf(document.activeElement);e.preventDefault();b[(k+(e.shiftKey?-1:1)+b.length)%b.length].focus()}});
 d.addEventListener("touchstart",e=>{x0=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
 d.addEventListener("touchend",e=>{if(x0===null||(window.visualViewport&&visualViewport.scale>1.05))return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50)ver(i+(dx<0?1:-1));x0=null});
})();
// Contadores anónimos y sin cookies (sólo totales diarios por página/botón en el servidor de licencias).
(()=>{
 if(location.protocol!=="https:")return;
 const ep="https://licencias-apps.nachosumo.workers.dev/api/evento";
 // Canal de origen (?ref=x, fb, ig, wa, li…): se guarda en este navegador (localStorage, sin cookies) 30 días, sólo el nombre del canal.
 let ref="";
 try{
  const q=(new URLSearchParams(location.search).get("ref")||"").toLowerCase();
  const ok=/^[a-z0-9_-]{1,32}$/.test(q);
  const g=JSON.parse(localStorage.getItem("ss_ref")||"null");
  if(g&&g.r&&Date.now()-g.t<2592e6)ref=g.r;
  else if(ok){ref=q;localStorage.setItem("ss_ref",JSON.stringify({r:q,t:Date.now()}))}
  if(ok)sessionStorage.setItem("ss_ref_ses",q);
 }catch(e){}
 const enviar=(evento,app)=>{
  if(!app||!/^[a-z0-9_-]{1,48}$/.test(app))return;
  const body=JSON.stringify(ref?{evento,app,ref}:{evento,app});
  if(navigator.sendBeacon){try{if(navigator.sendBeacon(ep,new Blob([body],{type:"text/plain"})))return}catch(e){}}
  fetch(ep,{method:"POST",headers:{"Content-Type":"text/plain"},body,keepalive:true,mode:"cors"}).catch(()=>{});
 };
 const p=location.pathname.replace(/\/+$/,"");
 let pag="home";
 const m=p.match(/\/apps\/([a-z0-9-]+)\.html$/);
 if(m)pag=m[1];
 else{const d=p.match(/\/([a-z0-9-]+)\.html$/);if(d&&d[1]!=="index")pag=d[1];}
 enviar("vista",pag);
 document.addEventListener("click",e=>{
  const c=e.target.closest("[data-comprar]");
  if(c){enviar("clic_comprar",c.dataset.comprar);return}
  const d=e.target.closest("[data-descarga], .descargas a[href], a[download][href]");
  if(d){const id=d.dataset.descarga||(m?m[1]:"");if(id)enviar("clic_probar",id);return}
 },{passive:true});
})();

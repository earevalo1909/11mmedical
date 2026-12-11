/* 11M Medical Gestion v1.58 - reorganizacion visual y navegacion. No modifica las colecciones de datos. */
(function(){
 'use strict';
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const N=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const F=n=>'S/ '+(Number(n)||0).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
 const ico={home:'⌂',sales:'▤',delivery:'⇥',catalog:'▧',compare:'⇄',products:'⬡',clients:'♙',cash:'S/',reports:'▥',settings:'⚙',allies:'♧',payments:'▣',visit:'◷',excel:'▦',logout:'↪'};
 const menu=[
  {title:'OPERACIÓN',items:[['home','Inicio','home'],['orders','Ventas','sales'],['deliveries158','Entregas','delivery'],['followups','Seguimientos','visit']]},
  {title:'ATENCIÓN COMERCIAL',items:[['catalogo','Catálogo comercial','catalog'],['compare158','Comparar productos','compare']]},
  {title:'ADMINISTRACIÓN',items:[['products','Gestión de productos','products'],['clients158','Clientes','clients'],['cash158','Caja','cash'],['reports158','Reportes','reports'],['allies','Comercios aliados','allies'],['excel158','Importar Excel','excel'],['config158','Configuración','settings']]}
 ];
 let compareSelected=[],compareQuery='',chosenProductId='';
 const products=()=>typeof state!=='undefined'&&Array.isArray(state.products)?state.products:[];
 const product=id=>products().find(p=>String(p._id)===String(id));
 const urlOf=p=>[p?.catalogPhotoUrl,p?.photoUrl,p?.imageUrl,p?.imageURL,p?.image,p?.photo,p?.thumbnailUrl,...(Array.isArray(p?.photos)?p.photos:[])].find(s=>typeof s==='string' && /^https:\/\//i.test(s));
 function imageBlock(p,cls='ui158-photo'){
   const u=urlOf(p);
   return `<span class="${cls} ${u?'':'empty'}" data-img-product="${E(p?._id)}">${u?`<img src="${E(u)}" alt="Foto de ${E(p?.name)}" loading="lazy" onerror="this.remove()">`:'▧'}</span>`;
 }
 function hydrate(root){
   if(!root || !('indexedDB' in window))return;
   const nodes=[...root.querySelectorAll('[data-img-product]')]; if(!nodes.length)return;
   let rq;try{rq=indexedDB.open('11MMedicalCatalogPhotos',1)}catch(e){return;}
   rq.onupgradeneeded=()=>{const db=rq.result;if(!db.objectStoreNames.contains('images')){const s=db.createObjectStore('images',{keyPath:'id',autoIncrement:true});s.createIndex('productId','productId',{unique:false})}};
   rq.onsuccess=()=>{
    const db=rq.result;if(!db.objectStoreNames.contains('images')){db.close();return;}
    const map=new Map(nodes.map(n=>[String(n.dataset.imgProduct),n])); const found=new Set();
    const tx=db.transaction('images','readonly');const cursor=tx.objectStore('images').index('productId').openCursor();
    cursor.onsuccess=()=>{const cur=cursor.result;if(!cur)return;const id=String(cur.value.productId), node=map.get(id);
      if(node && node.isConnected && !found.has(id) && cur.value.blob instanceof Blob){
       found.add(id);const u=URL.createObjectURL(cur.value.blob);const img=document.createElement('img');img.alt='Fotografía del producto';img.src=u;img.onload=()=>URL.revokeObjectURL(u);img.onerror=()=>URL.revokeObjectURL(u);node.replaceChildren(img);node.classList.remove('empty');
      } cur.continue();};
    tx.oncomplete=()=>db.close();tx.onerror=()=>db.close();
   };
 }
 function menuRender(){
  const root=document.getElementById('ui156Nav');if(!root)return;
  root.classList.add('ui158-drawer');
  root.innerHTML=`<div class="ui158-brand"><img src="logo_11m_enterprise.png" alt="11M Medical"><div><strong>11M Medical</strong><small>Gestión</small></div><button type="button" data-menu-close aria-label="Cerrar menú">×</button></div>`+
   menu.map(g=>`<div class="ui158-menugroup"><div class="ui158-menutitle">${g.title}</div>${g.items.map(([id,label,icon])=>`<button type="button" data-go158="${id}" data-menu-page="${id}"><span class="ui158-menuicon">${ico[icon]||'•'}</span><span>${label}</span></button>`).join('')}</div>`).join('')+
   '<div class="ui158-menu-footer">11M Medical · Administración comercial</div>';
  root.addEventListener('click',e=>{if(e.target.closest('[data-menu-close]')){window.MedicalUI156?.toggle(false);return;} const b=e.target.closest('[data-go158]');if(b)navigate(b.dataset.go158);});
  const toolbar=document.querySelector('.topbar .title');if(toolbar){const strong=toolbar.querySelector('strong');if(strong)strong.textContent='11M Medical';const subtitle=toolbar.querySelector('small');if(subtitle)subtitle.textContent='Gestión';}
  const nav=document.querySelector('#appScreen>.nav');if(nav){
   nav.innerHTML=[['home','Inicio','home'],['catalogo','Catálogo','catalog'],['orders','Ventas','sales'],['more','Más','settings']].map(([id,label,icon])=>`<button type="button" data-tab158="${id}"><b>${ico[icon]}</b>${label}</button>`).join('');
   nav.addEventListener('click',e=>{const b=e.target.closest('[data-tab158]');if(b)navigate(b.dataset.tab158)});
  }
 }
 function setActive(page){
  document.querySelectorAll('[data-menu-page]').forEach(b=>b.classList.toggle('active',b.dataset.menuPage===page));
  const tab=page==='catalogoDetalle'||page==='compare158'?'catalogo':page==='products'||page==='cash158'||page==='clients158'||page==='reports158'||page==='config158'||page==='allies'?'more':['pending158','deliveries158'].includes(page)?'orders':page;
  document.querySelectorAll('[data-tab158]').forEach(b=>b.classList.toggle('active',b.dataset.tab158===tab));
  const quick=document.getElementById('quickMoney');if(quick)quick.classList.toggle('hide',!['home','orders'].includes(page));
  const fab=document.getElementById('fab');if(fab)fab.classList.toggle('hide',!['products','orders','followups','allies'].includes(page));
  const h=document.querySelector('.topbar .title strong');if(h)h.textContent='11M Medical';const sub=document.querySelector('.topbar .title small');if(sub)sub.textContent='Gestión';
  window.MedicalUI156?.toggle(false);
 }
 function navigate(page,id){
  if(page==='excel158'){navigate('products');window.catalogImportModal?.();return;}
  if(['clients158','cash158','reports158','config158'].includes(page)){
   const target={clients158:'clients',cash158:'cash',reports158:'stats',config158:'config'}[page];window.go('more');window.openMoreSection?.(target);setActive(page);window.scrollTo(0,0);return;
  }
  if(page==='deliveries158'){window.go('orders');const b=document.querySelector('#orderFilters [data-filter="ALL"]');window.setOrderFilter?.('ALL',b);setActive(page);window.scrollTo(0,0);return;}
  if(page==='pending158'){window.go('orders');const b=document.querySelector('#orderFilters [data-filter="PENDING"]');window.setOrderFilter?.('PENDING',b);setActive(page);window.scrollTo(0,0);return;}
  if(page==='catalogoDetalle'){chosenProductId=String(id||chosenProductId);renderDetail();}
  if(page==='compare158'){if(id){const p=product(id);if(p && !compareSelected.includes(String(id))) compareSelected.push(String(id));}renderCompare();}
  if(page==='payment158'){navigate('catalogo');return;}
  window.go(page);
  if(page==='catalogo'){window.MedicalUI157?.refresh();}
  if(page==='home'){syncHome();}
  setActive(page);window.scrollTo(0,0);
 }
 function ensurePage(id,title){let el=document.getElementById('page-'+id);if(el)return el;el=document.createElement('main');el.className='page ui158-page';el.id='page-'+id;el.innerHTML=`<div class="ui158-page-header"><button class="ui158-back" type="button" data-go158="catalogo" aria-label="Volver">←</button><h1>${title}</h1></div><div class="ui158-content"></div>`;document.getElementById('page-catalogo')?.insertAdjacentElement('afterend',el);el.addEventListener('click',e=>{const b=e.target.closest('[data-go158]');if(b)navigate(b.dataset.go158);});return el;}
 function renderDetail(){
   const p=product(chosenProductId); const page=ensurePage('catalogoDetalle','Detalle del producto');const el=page.querySelector('.ui158-content');
   if(!p){el.innerHTML='<p class="ui158-empty">Producto no encontrado</p>';return;}
   el.innerHTML=`<section class="ui158-detail"><h2>${E(p.name||'Producto')}</h2><p>${E(p.brand||'')} ${p.brand&&p.category?'·':''} ${E(p.category||'')}</p><strong>${F(p.price)}</strong></section><div class="ui158-detail-actions">
    <button type="button" data-info158="photos">${ico.catalog}<span><b>Fotos</b><small>Ver y compartir fotografías</small></span><em>›</em></button>
    <button type="button" data-info158="description">▤<span><b>Descripción</b><small>Copiar texto comercial</small></span><em>›</em></button>
    <button type="button" data-info158="price">S/<span><b>Precio</b><small>Copiar o modificar precio</small></span><em>›</em></button></div>`;
   el.querySelectorAll('[data-info158]').forEach(b=>b.addEventListener('click',()=>{const action=b.dataset.info158;if(action==='photos')window.Catalog155?.showPhotos(p._id);else if(action==='description')window.Catalog155?.description(p._id);else if(action==='price')window.Catalog155?.price(p._id);}));
 }
 function compareCard(p,selected){return `<article class="ui158-compare-row" data-id="${E(p._id)}"><span><b>${E(p.name)}</b><small>${E(p.brand||p.category||'')}</small></span><button type="button" data-add158="${E(p._id)}" ${selected?'disabled':''}>${selected?'✓':'＋'} ${selected?'Añadido':'Agregar'}</button></article>`;}
 function renderCompare(){
   const page=ensurePage('compare158','Comparar productos');
   const el=page.querySelector('.ui158-content');
   const all=products().filter(p=>p.active!==false);compareSelected=compareSelected.filter(id=>all.some(p=>String(p._id)===id));
   const filtered=all.filter(p=>N(p.name).includes(N(compareQuery))).sort((a,b)=>String(a.name).localeCompare(String(b.name),'es'));
   el.innerHTML=`<p class="ui158-intro">Elige dos o más productos.</p><div class="ui158-inputsearch"><span>⌕</span><input id="ui158CompareSearch" type="search" placeholder="Buscar por nombre..." value="${E(compareQuery)}"></div>
      <div class="ui158-subtitle"><h2>Lista de productos</h2><small>${filtered.length} artículos</small></div><div class="ui158-compare-list">${filtered.slice(0,70).map(p=>compareCard(p,compareSelected.includes(String(p._id)))).join('')||'<p class="ui158-empty">No hay coincidencias.</p>'}</div>
      <section class="ui158-selection"><div class="ui158-subtitle"><h2>Productos seleccionados</h2><small>${compareSelected.length}</small></div><div class="ui158-chosen">${compareSelected.map(id=>{const p=product(id);return p?`<article class="ui158-compare-row"><span><b>${E(p.name)}</b><small>${E(p.brand||p.category||'')}</small></span><button class="ui158-remove" type="button" aria-label="Quitar ${E(p.name)}" data-remove158="${E(id)}">×</button></article>`:''}).join('')||'<p class="ui158-empty">Aún no seleccionas productos.</p>'}</div><div class="ui158-selection-actions"><button type="button" data-focus158="1">＋ Agregar otro</button><button type="button" data-clear158="1">Limpiar</button></div></section>
      <button class="ui158-copy-prompt" type="button" data-prompt158="1" ${compareSelected.length<2?'disabled':''}>▣ Copiar prompt para ChatGPT</button>`;
   const input=el.querySelector('#ui158CompareSearch');input?.addEventListener('input',e=>{compareQuery=e.target.value;const start=input.selectionStart;renderCompare();const i=document.getElementById('ui158CompareSearch');i?.focus();try{i?.setSelectionRange(start,start)}catch{}});
   if(!el.dataset.ui158Bound){el.addEventListener('click',compareClick);el.dataset.ui158Bound='1';}
 }
 function compareClick(e){const b=e.target.closest('button');if(!b)return;const add=b.dataset.add158,remove=b.dataset.remove158;
   if(add){if(!compareSelected.includes(add))compareSelected.push(add);renderCompare();return;}
   if(remove){compareSelected=compareSelected.filter(v=>v!==remove);renderCompare();return;}
   if('clear158' in b.dataset){compareSelected=[];renderCompare();return;}
   if('focus158' in b.dataset){document.getElementById('ui158CompareSearch')?.focus();return;}
   if('prompt158' in b.dataset){copyPrompt();return;}
 }

 async function copyPrompt(){const selected=compareSelected.map(product).filter(Boolean);if(selected.length<2)return;
   const descriptions=selected.map((p,i)=>`PRODUCTO ${i+1}:\nNombre: ${p.name||'No registrado'}\nMarca: ${p.brand||'No registrada'}\nModelo: ${p.catalogModel||'No registrado'}\nDescripción: ${p.catalogDescription||'No registrada'}\nCaracterísticas: ${p.catalogSpecs||'No registradas'}\nBeneficios documentados: ${p.catalogBenefits||'No registrados'}`).join('\n\n');
   const msg=`Actúa como un asesor comercial de equipos médicos y rehabilitación. Compara estos ${selected.length} productos para responder directamente a un cliente por WhatsApp o Messenger:\n\n${descriptions}\n\nRedacta un mensaje comercial claro, profesional y amable de aproximadamente 120 a 180 palabras. Explica diferencias reales, beneficios documentados y para qué necesidad puede convenir cada artículo. Usa pocos emojis y finaliza invitando a consultar. No inventes especificaciones, afirmaciones clínicas ni resultados médicos. Si faltan datos, indícalo sin suponer. Entrega únicamente el mensaje listo para enviar.`;
   try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(msg);else throw Error('Sin portapapeles');alert('Prompt copiado. Pégalo en ChatGPT.');}
   catch(e){const txt=document.createElement('textarea');txt.value=msg;txt.style.cssText='position:fixed;top:50px;left:10px;opacity:.01';document.body.appendChild(txt);txt.select();const ok=document.execCommand('copy');txt.remove();alert(ok?'Prompt copiado. Pégalo en ChatGPT.':'No se pudo copiar el prompt en este dispositivo.');}
 }
 function editDescription(id){
   const p=product(id);if(!p)return;
   window.modal?.('Descripción comercial',`<div class="field"><label>Descripción del producto</label><textarea id="ui158Description" rows="7" placeholder="Describe el producto...">${E(p.catalogDescription||'')}</textarea></div><button type="button" class="btn primary block" onclick="MedicalUI158.saveDescription('${E(id)}')">Guardar descripción</button>`);
 }
 function descriptionOnly(id){
   const p=product(id);if(!p)return;
   window.modal?.('Descripción',`<div class="field"><textarea id="cvText" rows="8" placeholder="Aún no tiene descripción">${E(p.catalogDescription||'')}</textarea></div><button class="btn primary block" onclick="Catalog155.copyField('cvText')">Copiar descripción</button><button class="btn light block" onclick="MedicalUI158.editDescription('${E(id)}')">Editar descripción guardada</button>`);
 }
 function saveDescription(id){const field=document.getElementById('ui158Description');if(!field)return;const text=field.value.trim();if(!text){alert('Escribe una descripción.');return;}try{Native.save('products',id,JSON.stringify({catalogDescription:text}));window.closeModal?.();}catch(e){alert('No se pudo guardar la descripción: '+e.message)}}
 function renderPayment(){const page=ensurePage('payment158','Pagos y envíos');const c=page.querySelector('.ui158-content');c.innerHTML='<div class="ui158-payment"><span class="ui158-paymenticon">▣</span><h2>Mensaje general</h2><p>Un solo mensaje para todos tus clientes.</p><button type="button" data-payment158="1">Ver, copiar o editar mensaje</button></div>';c.querySelector('[data-payment158]')?.addEventListener('click',()=>window.Catalog155?.payment());}
 function syncHome(){
  const home=document.getElementById('page-home');if(!home)return;
  home.classList.add('ui158-home');
  const welcome=document.getElementById('ui156HomeWelcome');if(welcome){welcome.innerHTML='<div class="ui158-welcome"><span>¡Hola!</span><b>Bienvenido a 11M Medical</b><small>Todo tu negocio en un solo lugar</small></div><div class="ui158-welcome-icon">✚</div>';}
  const heading=home.querySelector('.page-heading');if(heading){const title=heading.querySelector('h1');if(title)title.textContent='Resumen del negocio';const subtitle=heading.querySelector('p');if(subtitle)subtitle.textContent='';}
  const orders=Array.isArray(state?.orders)?state.orders:[];
  const delivered=orders.filter(o=>o.state==='DELIVERED'||o.state==='DELIVERED_FULL'||o.deliveryStatus==='DELIVERED').length;
  const pending=orders.filter(o=>o.state==='PENDING_DELIVERY'||o.deliveryStatus==='PENDING').length;
  const counts=[['Ventas',orders.length,'orders','sales'],['Entregadas',delivered,'orders','delivery'],['Pendientes',pending,'pending158','visit'],['Productos',products().length,'products','products']];
  if(!document.getElementById('ui158Summary')){
   const summary=document.createElement('section');summary.id='ui158Summary';summary.className='ui158-summary';welcome?.insertAdjacentElement('afterend',summary);
  }
  const summary=document.getElementById('ui158Summary');if(summary){summary.innerHTML=counts.map(([name,value,target,ic],i)=>`<button type="button" class="ui158-summary-card s${i}" data-go158="${target}"><span class="ui158-summary-icon">${ico[ic]}</span><span class="ui158-summary-name">${name}</span><strong>${value}</strong></button>`).join('');summary.onclick=e=>{const b=e.target.closest('[data-go158]');if(b)navigate(b.dataset.go158);};}
  let tools=document.getElementById('ui158Quick');if(!tools){tools=document.createElement('section');tools.id='ui158Quick';tools.className='ui158-quick';summary?.insertAdjacentElement('afterend',tools);}
  tools.innerHTML='<h2>Accesos rápidos</h2><div class="ui158-quickgrid">'+[['catalogo','Catálogo comercial','catalog'],['compare158','Comparar productos','compare'],['orders','Ventas','sales'],['deliveries158','Entregas','delivery']].map(([id,label,ic])=>`<button type="button" data-go158="${id}"><span>${ico[ic]}</span><b>${label}</b><em>›</em></button>`).join('')+'</div>';
  tools.onclick=e=>{const b=e.target.closest('[data-go158]');if(b)navigate(b.dataset.go158);};
  const existing=document.getElementById('ui157HomeTools');if(existing)existing.hidden=true;
  const p=document.getElementById('homePending');if(p)p.hidden=true;
  const follow=home.querySelector('#homeFollowups');if(follow)follow.hidden=true;
 }
 function simplifyCatalog(){
  const page=document.getElementById('page-catalogo');if(!page)return;
  page.classList.add('ui158-catalog');
  const head=page.querySelector('.page-heading h1');if(head)head.textContent='Catálogo comercial';
  const sub=page.querySelector('.page-heading p');if(sub)sub.textContent='Mensajes rápidos para clientes';
  if(!document.getElementById('ui158CatalogIntro')){
   const banner=page.querySelector('.ui157-banner');if(banner)banner.hidden=true;
   const actions=page.querySelector('.ui157-quick-actions');if(actions)actions.hidden=true;
  }
  const list=page.querySelector('#ui157List');if(list && !list.dataset.ui158Attached){list.dataset.ui158Attached='1';list.addEventListener('click',e=>{const item=e.target.closest('article[data-product-id]');if(!item)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();navigate('catalogoDetalle',item.dataset.productId);},true);}
 }
 function init(){if(!document.getElementById('appScreen'))return;
  menuRender();simplifyCatalog();
  const oldGo=window.go; window.go=function(page){const result=oldGo.apply(this,arguments);if(page==='catalogo')window.MedicalUI157?.refresh();setActive(page);if(page==='home')syncHome();return result;};
  const prev=window.MedicalUI156?.go; if(prev)window.MedicalUI156.go=function(p){if(p==='compare')return navigate('compare158');return navigate(p);};
  const homeWelcome=document.getElementById('ui156HomeWelcome');homeWelcome?.classList.add('ui158-hero');
  // Las pantallas administrativas reutilizan los formularios actuales, no duplican colecciones.
  const productHeading=document.querySelector('#page-products .page-heading h1');if(productHeading)productHeading.textContent='Gestión de productos';
  const productSubtitle=document.querySelector('#page-products .page-heading p');if(productSubtitle)productSubtitle.textContent='Registro y actualización';
  const catalogFoot=document.querySelector('#page-catalogo .ui157-footnote');if(catalogFoot)catalogFoot.hidden=true;
  const oldCompare=window.Catalog155?.compare;
  if(oldCompare)window.Catalog155.compare=function(id){navigate('compare158',id);};
  if(window.Catalog155){window.Catalog155.edit=editDescription;window.Catalog155.description=descriptionOnly;}
  const root=document.getElementById('ui157List');if(root)root.setAttribute('aria-label','Selecciona un producto para ver las opciones de mensajes');
  window.MedicalUI158={go:navigate,refresh:syncHome,editDescription,saveDescription};
  syncHome();setActive(state?.page||'home');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

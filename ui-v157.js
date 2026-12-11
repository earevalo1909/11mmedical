/* 11M Medical Gestión v1.57 — área separada de atención comercial.
 * Fuente única de verdad: state.products / Firebase, sin duplicar productos.
 * Conserva Catalog155, entregas, facturación y funciones existentes.
 */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const fmt = value => 'S/ ' + (Number(value)||0).toLocaleString('es-PE',{minimumFractionDigits:2, maximumFractionDigits:2});
  const svg = (name) => {
    const paths = {
      photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 5-5 4 3 4-4 4 5"/>',
      box:'<path d="M3 7 12 3l9 4v10l-9 4-9-4zM3 7l9 5 9-5M12 12v9"/>',
      search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
      document:'<path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h7"/>',
      price:'<path d="M20 12 12 4H4v8l8 8z"/><circle cx="8.5" cy="8.5" r="1"/>',
      delivery:'<rect x="3" y="7" width="12" height="10"/><path d="M15 10h3l3 4v3h-6"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
      compare:'<path d="M5 7h14l-3-3m3 3-3 3M19 17H5l3-3m-3 3 3 3"/>',
      chevron:'<path d="m9 5 7 7-7 7"/>',
      edit:'<path d="M4 20h4l11-11-4-4L4 16zM13 7l4 4"/>',
      message:'<path d="M21 11a8 8 0 0 1-8 8H5l-2 2v-9a9 9 0 1 1 18-1z"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">'+(paths[name]||paths.box)+'</svg>';
  };
  let searchText = '', selectedCategory = '', photoRenderToken = 0;
  const photoUrls = [];

  function catalogPage() {
    let page = document.getElementById('page-catalogo');
    if (page) return page;
    page = document.createElement('main');
    page.className = 'page ui157-page';
    page.id = 'page-catalogo';
    page.innerHTML = `<div class="page-heading ui157-heading"><div><h1>Catálogo comercial</h1><p>Selecciona un producto y prepara el mensaje para tu cliente</p></div></div>
    <section class="ui157-banner"><div class="ui157-banner-icon">${svg('message')}</div><div><strong>Respuestas rápidas para tus clientes</strong><p>Fotos, descripción, precio y condiciones de entrega desde tus productos registrados.</p></div></section>
    <div class="ui157-quick-actions"><button type="button" data-general="payment">${svg('delivery')}<span>Mensaje de pagos y envíos</span></button><button type="button" data-general="compare">${svg('compare')}<span>Comparar productos</span></button></div>
    <div class="ui157-catalog-categories"><div class="ui157-inline-title"><h2>Categorías</h2><span id="ui157CategoryCount"></span></div><div id="ui157Categories" class="ui157-category-scroll"></div></div>
    <label class="ui157-search-label" for="ui157Search">Buscar por nombre del producto</label>
    <div class="ui157-search">${svg('search')}<input id="ui157Search" autocomplete="off" placeholder="Escribe el nombre del producto..." type="search" aria-label="Buscar producto por nombre"></div>
    <div class="ui157-inline-title ui157-results-title"><h2>Productos para compartir</h2><span id="ui157Count"></span></div>
    <div id="ui157List" class="ui157-grid" aria-live="polite"></div>
    <p class="ui157-footnote">Los productos y sus datos se administran en «Productos». El catálogo comercial utiliza esos mismos registros, sin crear copias.</p>`;
    document.getElementById('page-products')?.insertAdjacentElement('afterend', page);
    page.querySelector('#ui157Search')?.addEventListener('input', event=>{searchText=event.target.value;renderCards();});
    page.addEventListener('click', event=>{
      const catButton=event.target.closest('[data-category]');
      if(catButton && page.contains(catButton)) {
        selectedCategory=catButton.dataset.category;
        renderCatalog();return;
      }
      const general=event.target.closest('button[data-general]');
      if(general){
        if(general.dataset.general==='payment')window.Catalog155?.payment();
        if(general.dataset.general==='compare')window.Catalog155?.compare();
        return;
      }
      const btn=event.target.closest('button[data-catalog-action]');
      if(!btn)return;
      const id=btn.closest('article')?.dataset.productId;
      if(!id || !window.Catalog155)return;
      const action=btn.dataset.catalogAction;
      if(action==='photos')Catalog155.showPhotos(id);
      if(action==='description')Catalog155.description(id);
      if(action==='price')Catalog155.price(id);
      if(action==='delivery')Catalog155.payment();
      if(action==='compare')Catalog155.compare(id);
      if(action==='edit'){window.go('products');Catalog155.edit(id);}
    });
    return page;
  }

  function setupMenu(){
    const menu=document.getElementById('ui156Nav');
    if(!menu || menu.querySelector('[data-target="catalogo"]'))return;
    const productButton=menu.querySelector('[data-target="products"]');
    const catalogButton=document.createElement('button');
    catalogButton.type='button';catalogButton.dataset.target='catalogo';
    catalogButton.innerHTML=svg('message')+'<span>Catálogo comercial</span>';
    catalogButton.addEventListener('click',()=>navigate());
    productButton?.insertAdjacentElement('afterend', catalogButton);
    if (productButton) productButton.querySelector('span').textContent='Productos · registro';
  }

  function setupHome() {
    const home=document.getElementById('page-home');
    if(!home)return;
    const pending=document.getElementById('homePending');
    if(pending){pending.hidden=true; pending.style.display='none';const heading=pending.previousElementSibling;if(heading?.classList.contains('section-title')){heading.hidden=true;heading.style.display='none';}}
    const hero=document.getElementById('ui156HomeWelcome');
    const btn=hero?.querySelector('.ui156-home-actions button:first-child');
    if(btn){btn.onclick=()=>navigate();btn.innerHTML=svg('message')+' Catálogo comercial';}
    if(!document.getElementById('ui157HomeTools')) {
      const tools=document.createElement('section'); tools.id='ui157HomeTools'; tools.className='ui157-home-tools';
      tools.innerHTML='<div><span class="ui157-eyebrow">HERRAMIENTAS</span><h2>Todo listo para atender</h2><p>Organiza tus artículos y responde consultas en menos pasos.</p></div>'+
        '<div class="ui157-home-toolgrid"><button type="button" data-link="products">'+svg('edit')+'<span><b>Administrar productos</b><small>Imágenes, precios y descripciones</small></span>'+svg('chevron')+'</button>'+
        '<button type="button" data-link="catalogo">'+svg('message')+'<span><b>Responder a clientes</b><small>Mensajes listos para copiar</small></span>'+svg('chevron')+'</button></div>';
      const summary=home.querySelector('.stats.enterprise');
      summary?.insertAdjacentElement('afterend',tools);
      tools.addEventListener('click',event=>{const button=event.target.closest('button[data-link]');if(button)navigate(button.dataset.link);});
    }
    const heading=home.querySelector('.page-heading h1'); if(heading)heading.textContent='Tu negocio de un vistazo';
    const sub=home.querySelector('.page-heading p');if(sub)sub.textContent='Control de ventas y atención a clientes';
  }

  function navigate(page='catalogo'){
    if(page==='catalogo'){
      catalogPage();window.go('catalogo');renderCatalog();
    } else {window.go(page);}
    window.MedicalUI156?.toggle(false);
  }
  function urlFromProduct(p){
    for(const value of [p.catalogPhotoUrl,p.photoUrl,p.imageUrl,p.imageURL,p.image,p.photo,p.thumbnailUrl, ...(Array.isArray(p.photos)?p.photos.slice(0,1):[])]){
      if(typeof value==='string' && /^https:\/\//i.test(value))return value;
    }
    return null;
  }
  function productCard(p){
    const name=esc(p.name||'Sin nombre');
    const category=esc((window.canonicalCategory?.(p.category))||p.category||'Sin categoría');
    const brand=esc(p.brand||'');
    return `<article class="ui157-item" data-product-id="${esc(p._id)}" tabindex="0" aria-label="Abrir ${name}">
      <div class="ui157-item-top"><div class="ui157-item-summary"><h3>${name}</h3>
      <div class="ui157-item-sub">${brand}${brand?' · ':''}${category}</div>
      <b class="ui157-item-money">${fmt(p.price)}</b></div></div>
      </article>`;
  }
  function renderCatalog(){
    const panel=catalogPage(); if(!panel || !window.state && typeof state==='undefined')return;
    const products=Array.isArray(state.products)?state.products:[];
    const categories=[...new Set(products.map(p=>String(window.canonicalCategory?.(p.category)||p.category||'Sin categoría'))) ].sort((a,b)=>a.localeCompare(b,'es'));
    if(selectedCategory&&!categories.includes(selectedCategory))selectedCategory='';
    const nav=panel.querySelector('#ui157Categories');
    if(nav)nav.innerHTML=['',...categories].map((cat,index)=>`<button type="button" data-category="${esc(cat)}" class="${selectedCategory===cat?'active':''}">${index===0?'Todas':esc(cat)}</button>`).join('');
    const count=panel.querySelector('#ui157CategoryCount'); if(count)count.textContent=categories.length+' categorías';
    const input=panel.querySelector('#ui157Search');if(input && input.value!==searchText)input.value=searchText;
    renderCards();
  }
  function clearPhotos(){photoRenderToken++; for(const u of photoUrls){try{URL.revokeObjectURL(u)}catch(e){}} photoUrls.length=0;}
  function renderCards(){
    const box=document.getElementById('ui157List');if(!box)return;
    const products=Array.isArray(state?.products)?state.products:[];
    const wanted=norm(searchText);
    const matches=products.filter(p=>(!selectedCategory||String(window.canonicalCategory?.(p.category)||p.category||'Sin categoría')===selectedCategory)&&(!wanted||norm(p.name).includes(wanted))).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'es',{sensitivity:'base'}));
    const count=document.getElementById('ui157Count');if(count)count.textContent=matches.length+' artículos';
    clearPhotos();box.innerHTML=matches.length?matches.map(productCard).join(''):'<div class="ui157-empty">No se encontraron productos. Prueba otro nombre o selecciona todas las categorías.</div>';
    // No descargar fotografías en las listas. Acceso opcional solo dentro de la ficha.
  }
  function hydratePhotos(matches){
    if(!matches.length || !('indexedDB' in window))return;
    const version=photoRenderToken;
    let request;
    try{request=indexedDB.open('11MMedicalCatalogPhotos',1)}catch(e){return;}
    request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('images')){const s=db.createObjectStore('images',{keyPath:'id',autoIncrement:true});s.createIndex('productId','productId',{unique:false})}};
    request.onsuccess=()=>{
      const db=request.result;
      if(!db.objectStoreNames.contains('images')){db.close();return;}
      const targets=new Map(matches.map(x=>[String(x._id),true]));
      const seen=new Set();
      const tx=db.transaction('images','readonly');
      const cursor=tx.objectStore('images').index('productId').openCursor();
      cursor.onsuccess=()=>{
        const current=cursor.result;if(!current)return;
        const key=String(current.value.productId);
        if(version===photoRenderToken && targets.has(key)&&!seen.has(key)&&current.value.blob instanceof Blob){
          const card=[...document.querySelectorAll('#ui157List article[data-product-id]')].find(el=>el.dataset.productId===key);
          const photo=card?.querySelector('.ui157-product-photo');
          if(photo){seen.add(key);const src=URL.createObjectURL(current.value.blob);photoUrls.push(src);const img=document.createElement('img');img.src=src;img.alt='Fotografía guardada del producto';img.loading='lazy';photo.replaceChildren(img);photo.classList.remove('ui157-no-photo');}
        }
        current.continue();
      };
      tx.oncomplete=()=>db.close();tx.onerror=()=>db.close();
    };
  }
  function init(){
    if(!document.getElementById('appScreen'))return;
    catalogPage();setupMenu();setupHome();
    const oldGo=window.go;
    window.go=function(page,btn){const result=oldGo.apply(this,arguments);if(page==='catalogo'){
      document.getElementById('fab')?.classList.add('hide');
      document.getElementById('quickMoney')?.classList.add('hide');
      const title=document.querySelector('.topbar .title strong');if(title)title.textContent='Catálogo comercial';
      const subtitle=document.querySelector('.topbar .title small');if(subtitle)subtitle.textContent='Atención rápida a clientes';
      document.querySelectorAll('#ui156Nav button[data-target]').forEach(el=>el.classList.toggle('active',el.dataset.target==='catalogo'));
      renderCatalog();
    }else{
      const title=document.querySelector('.topbar .title strong');
      if(title && page==='products')title.textContent='Productos';
      document.querySelectorAll('#ui156Nav button[data-target="catalogo"]').forEach(el=>el.classList.remove('active'));
    }
    if(page==='home')setupHome();return result;};
    const oldMenuGo=window.MedicalUI156?.go;
    if(oldMenuGo)window.MedicalUI156.go=function(page){if(page==='catalogo')return navigate();return oldMenuGo(page);};
    const productPage=document.getElementById('page-products');
    const sub=productPage?.querySelector('.page-heading p');if(sub)sub.textContent='Registra artículos, fotografías y datos comerciales';
    const heading=productPage?.querySelector('.page-heading');
    if(heading && !document.getElementById('ui157ProductHint'))heading.insertAdjacentHTML('afterend','<div id="ui157ProductHint">Aquí administras los productos. Para copiar fotos y mensajes, abre <button type="button" id="ui157GoCatalog">Catálogo comercial →</button></div>');
    document.getElementById('ui157GoCatalog')?.addEventListener('click',()=>navigate());
    if(state?.page==='catalogo')renderCatalog();
  }
  window.MedicalUI157={go:navigate,refresh:renderCatalog};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

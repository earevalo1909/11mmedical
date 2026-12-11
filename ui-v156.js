/* 11M Medical Gestión v1.56 — presentación global, navegación lateral y catálogo simplificado.
 * La lógica de ventas, clientes, importación, Firebase y los datos existentes no se alteran.
 */
(function () {
  'use strict';
  const html = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
  const moneyText = (p) => 'S/ ' + (Number(p?.price) || 0).toFixed(2);
  const icon = (name) => ({
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    home:'<path d="m3 11 9-7 9 7M5 10v10h14V10M9 20v-6h6v6"/>',
    sales:'<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',
    box:'<path d="M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 5 8-5M12 12v9"/>',
    pending:'<path d="M12 8v5l3 2M4 6l-2 2m18-2 2 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"/>',
    compare:'<path d="M5 7h14l-3-3m3 3-3 3M19 17H5l3-3m-3 3 3 3"/>',
    sheet:'<path d="M7 3h8l4 4v14H7zM15 3v5h4M10 13l5 5m0-5-5 5"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.9 4.9 7 7m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    document:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6"/>',
    photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 4 3 3-4 5 6"/>',
    price:'<path d="M20 11 12 3H4v8l8 8 8-8z"/><circle cx="8" cy="8" r="1"/>',
    delivery:'<path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    arrow:'<path d="m9 5 7 7-7 7"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    check:'<path d="M4 12l5 5L20 6"/>'
  })[name] || '';
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icon(name)+'</svg>';
  function navDrawer() {
    if (document.getElementById('ui156Nav')) return;
    const app = document.getElementById('appScreen'), header = app?.querySelector('.topbar');
    if (!app || !header) return;
    const button = document.createElement('button');
    button.type='button'; button.id='ui156Toggle'; button.className='ui156-menu-toggle'; button.setAttribute('aria-label','Abrir menú lateral');
    button.setAttribute('aria-expanded','false'); button.innerHTML = svg('menu'); button.onclick = () => window.MedicalUI156.toggle();
    header.insertBefore(button,header.firstChild);
    const backdrop = document.createElement('div'); backdrop.id='ui156Shade'; backdrop.className='ui156-shade'; backdrop.onclick=()=>window.MedicalUI156.toggle(false);
    const aside = document.createElement('aside'); aside.id='ui156Nav';aside.className='ui156-drawer';aside.setAttribute('aria-label','Navegación principal');
    aside.innerHTML=`<div class="ui156-drawer-brand"><img src="logo_11m_enterprise.png" alt="11M Medical"><div><strong>11M Medical</strong><span>Gestión comercial</span></div><button class="ui156-close" type="button" onclick="MedicalUI156.toggle(false)" aria-label="Cerrar menú">×</button></div><div class="ui156-drawer-section">MENÚ PRINCIPAL</div>
      <button data-target="home" onclick="MedicalUI156.go('home')">${svg('home')}<span>Inicio</span></button>
      <button data-target="orders" onclick="MedicalUI156.go('orders')">${svg('sales')}<span>Ventas</span></button>
      <button data-target="products" onclick="MedicalUI156.go('products')">${svg('box')}<span>Productos</span></button>
      <button data-target="pending" onclick="MedicalUI156.go('pending')">${svg('pending')}<span>Entregas pendientes</span></button>
      <button data-target="compare" onclick="MedicalUI156.go('compare')">${svg('compare')}<span>Comparar productos</span></button>
      <div class="ui156-drawer-section">HERRAMIENTAS</div>
      <button data-target="excel" onclick="MedicalUI156.go('excel')">${svg('sheet')}<span>Importar Excel</span></button>
      <button data-target="config" onclick="MedicalUI156.go('config')">${svg('settings')}<span>Configuración</span></button>
      <button data-target="more" onclick="MedicalUI156.go('more')">${svg('more')}<span>Más opciones</span></button>
      <div class="ui156-drawer-bottom"><span>✚</span> Organización clara para tu negocio</div>`;
    app.appendChild(backdrop); app.appendChild(aside);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
    syncNav();
  }
  function toggle(on) {
    const shown = on === undefined ? !document.body.classList.contains('ui156-drawer-open'):!!on;
    document.body.classList.toggle('ui156-drawer-open',shown);
    document.getElementById('ui156Toggle')?.setAttribute('aria-expanded',String(shown));
  }
  function syncNav() {
    const page = state?.page || 'home';
    document.querySelectorAll('#ui156Nav button[data-target]').forEach(b=>{
      const active = b.dataset.target === page;
      b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    });
    const topTitle = document.querySelector('.topbar .title strong');
    const subtitle = document.querySelector('#page-'+page+' .page-heading p')?.textContent || 'Gestión comercial';
    if(topTitle)topTitle.textContent=({home:'Inicio',orders:'Ventas',products:'Productos',more:'Administración',followups:'Entregas',allies:'Comercios aliados'})[page] || '11M Medical';
    const small=document.querySelector('.topbar .title small');if(small)small.textContent=subtitle;
  }
  function move(page){toggle(false); window.go(page);syncNav();window.scrollTo?.(0,0)}
  function goUI(target) {
    if(target==='compare'){toggle(false);window.Catalog155?.compare();return}
    if(target==='excel'){move('products');window.catalogImportModal?.();return}
    if(target==='config'){move('more');window.openMoreSection?.('config');return}
    if(target==='pending'){move('orders');
      const filter=document.querySelector('#orderFilters button[data-filter="PENDING"]');
      if(filter && typeof window.setOrderFilter==='function')window.setOrderFilter('PENDING',filter);
      return;
    }
    move(target);
  }
  function dashboard() {
    const home = document.getElementById('page-home');if(!home)return;
    const heading=home.querySelector('.page-heading');if(heading){const h=heading.querySelector('h1');if(h)h.textContent='Tu negocio de un vistazo';const p=heading.querySelector('p');if(p)p.textContent='Todo lo importante, en un solo lugar';}
    if(!document.getElementById('ui156HomeWelcome')){
      const hero=document.createElement('div');hero.id='ui156HomeWelcome';hero.className='ui156-home-hero';
      hero.innerHTML=`<div class="ui156-home-icon">✚</div><div class="ui156-home-message"><b>¡Bienvenido a 11M Medical!</b><span>Gestiona tus ventas, revisa las entregas y consulta tus productos con rapidez.</span></div><div class="ui156-home-actions"><button onclick="MedicalUI156.go('products')">${svg('box')} Catálogo</button><button onclick="MedicalUI156.go('orders')">${svg('sales')} Ventas</button></div>`;
      heading?.insertAdjacentElement('afterend',hero);
    }
    const cards=home.querySelectorAll('.stats.enterprise .stat');
    if(cards[1]){const name=cards[1].querySelector('.l');if(name)name.textContent='Entregadas';const hint=cards[1].querySelector('.hint');if(hint)hint.textContent='Ventas completadas';cards[1].setAttribute('role','button');cards[1].tabIndex=0;cards[1].onclick=()=>goUI('orders');}
    if(cards[2]){const name=cards[2].querySelector('.l');if(name)name.textContent='Pendientes';const hint=cards[2].querySelector('.hint');if(hint)hint.textContent='Por entregar';cards[2].setAttribute('role','button');cards[2].tabIndex=0;cards[2].onclick=()=>goUI('pending');}
  }
  let filterName='',selectedCategory='';
  function selectCategory(cat){selectedCategory=cat;productBrowser.category=cat||null;renderProducts();}
  function searchProducts(value){filterName=String(value??''); const current=document.getElementById('inventorySearch');if(current && current.value!==filterName)current.value=filterName;renderList();}
  function categoryArray() {
    const s=new Set((state?.products||[]).map(p=>window.canonicalCategory(p.category)));
    return [...s].sort((a,b)=>String(a).localeCompare(String(b),'es',{sensitivity:'base'}));
  }
  function productPhotoPlaceholder(){return '<span class="ui156-photo-icon">'+svg('photo')+'</span>'}
  function safeExistingPhoto(p){
    const values=[p.catalogPhotoUrl,p.photoUrl,p.imageUrl,p.imageURL,p.image,p.photo,p.thumbnailUrl,Array.isArray(p.photos)?p.photos[0]:null];
    const raw=values.find(v=>typeof v==='string' && /^https:\/\//i.test(v));
    return raw ? '<img loading="lazy" alt="Fotografía de '+html(p.name||'producto')+'" src="'+html(raw)+'" onerror="this.replaceWith(this.parentElement.ownerDocument.createElement(\'span\'))">' : productPhotoPlaceholder();
  }
  function productCard(p) {
    const status=p.active===false||(p.stock!=null&&Number(p.stock)<=0)?'No disponible':'Disponible';
    const cat=window.canonicalCategory(p.category);
    const id=html(p._id), name=html(p.name||'Producto'), brand=html(p.brand||'Sin marca');
    return `<article class="ui156-product-card" data-product-id="${id}">
       <div class="ui156-product-info"><div class="ui156-product-top"><h3>${name}</h3><span class="ui156-availability ${status==='Disponible'?'':'unavailable'}">${status}</span></div>
       <p>${brand}<span class="ui156-product-category"> · ${html(cat)}</span></p>
       <div class="ui164-card-end"><b class="ui156-product-price">${moneyText(p)}</b>
       <div class="ui156-product-more"><button type="button" onclick="Catalog155.open('${id}')">Ver ficha ${svg('arrow')}</button><button type="button" onclick="editProduct('${id}')" aria-label="Editar producto">Editar</button></div></div>
       </div></article>`;
  }
  function productStats(){
    const root=document.getElementById('inventorySummary');if(!root)return;
    const n=state.products,notAvailable=n.filter(x=>x.active===false||(x.stock!=null&&Number(x.stock)<=0)).length,cats=categoryArray();
    root.innerHTML=`<div class="ui156-inventory-stats"><div class="ui156-inv-stat">${svg('box')}<span>Productos</span><strong>${n.length}</strong></div><div class="ui156-inv-stat">${svg('pending')}<span>No disponibles</span><strong>${notAvailable}</strong></div><div class="ui156-inv-stat">${svg('price')}<span>Categorías</span><strong>${cats.length}</strong></div></div>`;
  }
  function renderProducts(){
    const root=document.getElementById('productsList'); if(!root)return;
    const categories=categoryArray();if(selectedCategory && !categories.includes(selectedCategory))selectedCategory='';
    const choices=['',...categories];
    root.innerHTML=`<section class="ui156-categories" aria-label="Categorías de productos"><div class="ui156-section-heading"><h2>Categorías</h2><button type="button" onclick="MedicalUI156.selectCategory('')">Ver todas ${svg('arrow')}</button></div>
      <div class="ui156-category-list">${choices.map((c,i)=>`<button type="button" class="ui156-category ${selectedCategory===c?'selected':''}" data-cat="${html(c)}" onclick="MedicalUI156.categoryByIndex(${i})">${i===0?'Todas':html(c)}</button>`).join('')}</div></section>
      <div class="ui156-results"><span id="ui156Count"></span><span>Orden alfabético</span></div><div id="ui156ProductList" class="ui156-product-list"></div>`;
    window.MedicalUI156._categories=choices;
    const search=document.getElementById('inventorySearch');if(search){search.value=filterName;search.placeholder='Buscar producto por nombre...';search.setAttribute('aria-label','Buscar producto por nombre');}
    productStats();renderList();
  }
  function renderList(){
    const box=document.getElementById('ui156ProductList');if(!box)return;
    const q=norm(filterName);
    const list=state.products.filter(p=>(!selectedCategory||window.canonicalCategory(p.category)===selectedCategory)&&(!q||norm(p.name).includes(q))).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'es',{sensitivity:'base'}));
    const count=document.getElementById('ui156Count');if(count)count.textContent=list.length+' producto'+(list.length===1?'':'s')+' encontrado'+(list.length===1?'':'s');
    revokeImages();box.innerHTML=list.length?list.map(productCard).join(''):'<div class="ui156-empty">No hay productos con ese nombre en esta categoría. Prueba otro nombre o selecciona «Todas».</div>';
    // Las listas no descargan ni muestran fotografías (v1.64).
  }
  const photoUrls=[];let photoRenderIndex=0;
  function revokeImages(){photoRenderIndex++;for(const u of photoUrls){try{URL.revokeObjectURL(u)}catch(e){}}photoUrls.length=0;}
  function injectPhotos(products){
    if(!('indexedDB' in window)||!products.length)return;
    const myTurn=photoRenderIndex;let req;
    try{req=indexedDB.open('11MMedicalCatalogPhotos',1)}catch(e){return}
    req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('images')){const s=d.createObjectStore('images',{keyPath:'id',autoIncrement:true});s.createIndex('productId','productId',{unique:false})}};
    req.onerror=()=>{};
    req.onsuccess=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains('images')){db.close();return}
      const wanted=new Set(products.map(p=>String(p._id))),seen=new Set();
      const tx=db.transaction('images','readonly');const index=tx.objectStore('images').index('productId');const cursor=index.openCursor();
      cursor.onsuccess=()=>{
        const item=cursor.result;if(!item)return;
        const key=String(item.value.productId);
        if(wanted.has(key)&&!seen.has(key)&&myTurn===photoRenderIndex){
          seen.add(key);const el=[...document.querySelectorAll('.ui156-product-card')].find(e=>e.dataset.photoKey===key)?.querySelector('.ui156-product-photo');
          if(el && item.value.blob instanceof Blob){const src=URL.createObjectURL(item.value.blob);photoUrls.push(src);const img=document.createElement('img');img.src=src;img.alt='Fotografía del producto';img.loading='lazy';el.replaceChildren(img)}
        }
        item.continue();
      };
      tx.oncomplete=()=>db.close();tx.onerror=()=>db.close();
    };
  }
  function customize() {
    navDrawer();dashboard();
    const products=document.getElementById('page-products');
    if(products){
      const title=products.querySelector('.page-heading h1');if(title)title.textContent='Productos';
      const originalToolbar=products.querySelector('.toolbar');if(originalToolbar){originalToolbar.classList.add('ui156-search-toolbar');const label=originalToolbar.querySelector('.filter-button');if(label)label.remove();const input=originalToolbar.querySelector('#inventorySearch');if(input){input.placeholder='Buscar producto por nombre...';input.setAttribute('aria-label','Buscar producto por nombre');}}
      products.querySelector('.page-heading .section-actions')?.classList.add('ui156-hide-heading-actions');
    }
    const pages={orders:['Ventas','Registro y seguimiento comercial'],more:['Administración','Herramientas del negocio'],home:['Tu negocio de un vistazo','Resumen diario']};
    for(const [key,info] of Object.entries(pages)){const page=document.getElementById('page-'+key);if(!page)continue;const h=page.querySelector('.page-heading h1'),p=page.querySelector('.page-heading p');if(h)h.textContent=info[0];if(p)p.textContent=info[1];}
    syncNav();
  }
  const previousGo=window.go;
  window.go=function(page,btn){const r=previousGo.apply(this,arguments);toggle(false);syncNav();if(page==='home')dashboard();if(page==='products')renderProducts();return r};
  window.renderProducts=renderProducts;
  window.inventorySearchAll=searchProducts;
  window.renderInventorySummary=productStats;
  window.backToProductFolders=function(){selectedCategory='';renderProducts()};
  window.openProductCategory=function(encoded){selectCategory(decodeURIComponent(encoded))};
  window.applyProductFilters=function(){searchProducts(document.getElementById('productSearch')?.value||'')};
  window.renderCategoryProducts=renderList;
  window.MedicalUI156={go:goUI,toggle,selectCategory,categoryByIndex(i){selectCategory(this._categories[i]||'')},_categories:[],refresh:renderProducts};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{customize();renderProducts()});
  else {customize();renderProducts()}
})();

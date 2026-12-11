/* 11M Medical — entrega programada y mensajes de WhatsApp. */
(function () {
  'use strict';
  let selectedId = '', saving = null, afterDelivery = '';
  const order = id => state.orders.find(o => o._id === id);
  const status = o => o.state === 'DELIVERED' ? 'DELIVERED' : o.deliveryStatus === 'EN_ROUTE' ? 'EN_ROUTE' : 'PENDING';
  const labels = {PENDING:'Pendiente', EN_ROUTE:'En camino', DELIVERED:'Entregado'};
  const products = o => normalizedItems(o).map(i => `${i.quantity} × ${i.productName}`).join('\n');
  function values() {
    return {deliveryDate:document.getElementById('deliveryDate154').value,
      deliveryFrom:document.getElementById('deliveryFrom154').value,
      deliveryTo:document.getElementById('deliveryTo154').value};
  }
  function validate(v) {
    const d = new Date(v.deliveryDate+'T12:00:00');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.deliveryDate) || !Number.isFinite(d.getTime()) || isoDateValue(d.getTime()) !== v.deliveryDate) return 'Selecciona una fecha de entrega válida';
    if (![v.deliveryFrom,v.deliveryTo].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Completa la hora inicial y final';
    if (v.deliveryTo <= v.deliveryFrom) return 'La hora final debe ser posterior a la inicial';
    return '';
  }
  function message(o,v,kind) {
    const greeting=`Hola, ${o.clientName || 'estimado cliente'} 👋\nSomos *11M MEDICAL*.`, list=products(o),
      date=v.deliveryDate ? humanIsoDate(v.deliveryDate) : 'Por coordinar',
      range=v.deliveryFrom && v.deliveryTo ? `${v.deliveryFrom} a ${v.deliveryTo}` : 'Por coordinar',
      address=typeof saleAddressV129==='function'?saleAddressV129(o):o.address||o.addressDistrict||'';
    if(kind==='DELIVERED') return `${greeting}\n\n✅ *Pedido entregado*\n${list}\n\n¡Gracias por tu compra y por confiar en 11M MEDICAL! Si tienes alguna consulta sobre tu pedido, escríbenos por aquí.`;
    return `${greeting}\n\n${kind==='EN_ROUTE'?'🚚 *Tu pedido está en camino*':'📦 *Entrega programada — pendiente*'}\n${list}\n\n📅 Fecha de entrega: ${date}\n🕒 Horario estimado: ${range}${address?'\n📍 Dirección: '+address:''}\n\n${kind==='EN_ROUTE'?'Por favor, mantente atento a tu teléfono para coordinar la recepción.':'Por favor, confírmanos si podrás recibir tu pedido en este horario.'}\n¡Gracias por tu compra!`;
  }
  window.deliveryPreview154=function(){
    const o=order(selectedId);if(!o)return;
    document.getElementById('deliveryMessage154').value=message(o,values(),document.getElementById('deliveryKind154').value);
  };
  window.openDelivery154=function(id){
    const o=order(id);if(!o)return toast('No se encontró la venta');
    selectedId=id;
    const current=status(o), delivered=current==='DELIVERED';
    modal('Entrega y mensajes', `<section id="deliveryPanel154">
      <div class="delivery-order-box"><b>${esc(o.clientName||'Cliente')}</b><span>Estado actual: ${labels[current]}</span></div>
      <div class="field"><label for="deliveryProducts154">Productos de la venta · autocompletados</label><textarea id="deliveryProducts154" rows="3" readonly>${esc(products(o))}</textarea></div>
      <div class="field"><label for="deliveryDate154">Fecha de entrega</label><input id="deliveryDate154" type="date" value="${esc(o.deliveryDate||'')}" onchange="deliveryPreview154()" ${delivered?'disabled':''}></div>
      <div class="grid2"><div class="field"><label for="deliveryFrom154">Desde</label><input id="deliveryFrom154" type="time" value="${esc(o.deliveryFrom||'')}" onchange="deliveryPreview154()" ${delivered?'disabled':''}></div><div class="field"><label for="deliveryTo154">Hasta</label><input id="deliveryTo154" type="time" value="${esc(o.deliveryTo||'')}" onchange="deliveryPreview154()" ${delivered?'disabled':''}></div></div>
      ${delivered?'':`<div class="btnrow equal"><button class="btn light" onclick="saveDelivery154('PENDING')">Guardar como pendiente</button><button class="btn primary" onclick="saveDelivery154('EN_ROUTE')">Marcar en camino</button></div><button class="btn light block" style="margin-top:10px" onclick="finishDelivery154()">Confirmar entrega</button>`}
      <div class="field" style="margin-top:20px"><label for="deliveryKind154">Mensaje para WhatsApp</label><select id="deliveryKind154" onchange="deliveryPreview154()">${Object.entries(labels).map(([k,v])=>`<option value="${k}" ${k===current?'selected':''}>${v}</option>`).join('')}</select><span class="sub">Elegir un mensaje no cambia el estado de la venta.</span></div>
      <div class="field"><label for="deliveryMessage154">Texto del mensaje · puedes editarlo</label><textarea id="deliveryMessage154" rows="11"></textarea></div>
      <button class="btn primary block" onclick="copyDelivery154()">Copiar mensaje</button>
      <p class="sub" role="status" id="deliveryFeedback154">Después de copiar, abre WhatsApp y pega el mensaje en el chat del cliente.</p>
      </section>`);
    window.deliveryPreview154();
  };
  window.saveDelivery154=function(next){
    if(saving)return toast('Espera a que termine el guardado');
    const o=order(selectedId);if(!o||o.state==='DELIVERED')return toast('La venta ya está entregada');
    if(!['PENDING','EN_ROUTE'].includes(next))return;
    const v=values(),error=validate(v);if(error)return toast(error);
    if(!window.Native)return toast('Guarda desde la aplicación Android');
    const patch={...v,state:'PENDING_DELIVERY',deliveryStatus:next,deliveryUpdatedAt:Date.now()};
    saving={id:o._id,patch};
    try { Native.save('orders',o._id,JSON.stringify(patch)); toast('Guardando entrega…'); }
    catch(e){saving=null;toast('No se pudo guardar la entrega');}
  };
  window.finishDelivery154=function(){
    if(saving)return toast('Espera a que termine el guardado');
    const o=order(selectedId);if(!o||o.state==='DELIVERED')return;
    const v=values(),error=validate(v);if(error)return toast(error);
    if(['deliveryDate','deliveryFrom','deliveryTo'].some(k=>v[k] !== (o[k]||'')))return toast('Guarda primero la fecha y el horario de entrega');
    afterDelivery=o._id;
    window.confirmOrderDelivery(o._id);
  };
  window.copyDelivery154=async function(){
    const box=document.getElementById('deliveryMessage154'),feedback=document.getElementById('deliveryFeedback154');
    if(!box||!box.value.trim())return toast('El mensaje está vacío');
    let copied=false;
    try{if(navigator.clipboard && window.isSecureContext){await navigator.clipboard.writeText(box.value);copied=true;}}catch(e){}
    if(!copied){box.focus();box.select();box.setSelectionRange(0,box.value.length);try{copied=document.execCommand('copy');}catch(e){}}
    feedback.textContent=copied?'Mensaje copiado. Abre WhatsApp y pégalo en el chat del cliente.':'Mantén pulsado el texto seleccionado y toca Copiar.';
    toast(copied?'Mensaje copiado':'Selecciona y copia el texto');
  };
  const oldCard=window.orderCard;
  window.orderCard=function(o){
    let html=oldCard(o);
    if(status(o)==='EN_ROUTE')html=html.replace(/>Pendiente</g,'>En camino<');
    const marker='<div class="order-actions">',at=html.lastIndexOf(marker);
    const panel=`<div class="delivery-summary154">${o.deliveryDate?`<p class="sub">Entrega: ${esc(humanIsoDate(o.deliveryDate))} · ${esc(o.deliveryFrom||'')}–${esc(o.deliveryTo||'')}</p>`:''}<button class="btn light block" data-delivery-id="${esc(o._id)}" onclick="openDelivery154(this.dataset.deliveryId)">Entrega y mensajes</button></div>`;
    return at>=0?html.slice(0,at)+panel+html.slice(at):html+panel;
  };
  const oldReceive=window.NativeEvents.receive.bind(window.NativeEvents);
  window.NativeEvents.receive=function(event,data){
    const pending=saving, returnedId=data?.id||data?._id;
    const saved=event==='saved:orders' && pending && returnedId===pending.id;
    if(saved){const o=order(pending.id);if(o)Object.assign(o,pending.patch);saving=null;}
    if(event==='error')saving=null;
    oldReceive(event,data);
    if(saved && selectedId===pending.id){window.openDelivery154(pending.id);toast('Entrega guardada');}
    if(event==='orderDelivered' && afterDelivery && (!returnedId || returnedId===afterDelivery)){
      const id=afterDelivery;afterDelivery='';const o=order(id);if(o)o.state='DELIVERED';
      window.openDelivery154(id);
    }
  };
})();

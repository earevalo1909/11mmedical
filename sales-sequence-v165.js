/* 11M Medical Gestión 1.65 — correlativos comerciales de ventas.
 * Mantiene los IDs internos de Firestore. Migra solo saleSequence/saleCode.
 * Para evitar saltos entre equipos, completar la primera migración desde un solo dispositivo.
 */
(function () {
  'use strict';
  const PREFIX = 'VTA-11M-';
  const MAX_NUMBER = 9999999;
  const codeById = new Map();
  let writeQueue = [];
  let saving = null;
  let migrationError = '';
  let lastCount = 0;
  let started = false;
  let syncing = false;
  const num = x => { const n = Number(x); return Number.isSafeInteger(n) && n > 0 && n <= MAX_NUMBER ? n : 0; };
  function format(n) { const v = num(n); return v ? PREFIX + String(v).padStart(7, '0') : PREFIX + 'PENDIENTE'; }
  function timestamp(o) {
    const v = o?.createdAt;
    if (typeof v === 'number') return v;
    if (typeof v === 'string') return Number(v) || Date.parse(v) || 0;
    if (v && typeof v === 'object') return Number(v.seconds || v._seconds || 0) * 1000 + Math.floor(Number(v.nanoseconds || v._nanoseconds || 0) / 1000000);
    return 0;
  }
  const ascending = (a, b) => timestamp(a) - timestamp(b) || String(a._id || '').localeCompare(String(b._id || ''));
  function currentId(v) { return String(typeof v === 'string' ? v : (v?._id || '')); }
  function code(v) {
    const id = currentId(v);
    if (id && codeById.has(id)) return format(codeById.get(id));
    if (v && typeof v === 'object' && num(v.saleSequence)) return format(v.saleSequence);
    const known = (typeof state !== 'undefined' && Array.isArray(state.orders)) ? state.orders.find(o => o._id === id) : null;
    return known && num(known.saleSequence) ? format(known.saleSequence) : format(0);
  }
  function visibleStatus() {
    let line = document.getElementById('saleSequenceStatus165');
    const heading = document.querySelector('#page-orders .page-heading');
    if (!line && heading) {
      line = document.createElement('p');
      line.id = 'saleSequenceStatus165';
      line.setAttribute('role', 'status');
      heading.appendChild(line);
    }
    if (!line) return;
    if (migrationError) {
      line.textContent = 'Numeración pendiente de sincronizar. Revisa la conexión a Firebase.';
      line.className = 'sequence165-warning';
      return;
    }
    if (saving || writeQueue.length) {
      line.textContent = 'Actualizando códigos de ventas en Firebase…';
      line.className = 'sequence165-pending';
    } else {
      line.textContent = lastCount ? `Códigos VTA-11M · ${lastCount} ventas registradas` : 'Códigos VTA-11M';
      line.className = 'sequence165-ok';
    }
  }
  function draw() {
    try { window.renderOrders?.(); } catch (e) {}
    try { window.renderCash?.(); } catch (e) {}
    try { window.renderHome?.(); } catch (e) {}
    visibleStatus();
  }
  function processNext() {
    if (saving || migrationError || !writeQueue.length || !window.Native?.save) { visibleStatus(); return; }
    saving = writeQueue.shift();
    try {
      // Solo se cambian los campos de numeración; no se alteran cliente, importes,
      // productos, createdAt, cash.orderId ni el ID del documento.
      window.Native.save('orders', saving.id, JSON.stringify({saleSequence: saving.n, saleCode: format(saving.n)}));
    } catch (e) {
      migrationError = e?.message || 'No se pudo guardar la numeración.';
      saving = null;
    }
    visibleStatus();
  }
  function reconcile() {
    const orders = (typeof state !== 'undefined' && Array.isArray(state.orders)) ? [...state.orders] : [];
    lastCount = orders.length;
    if (!orders.length) { codeById.clear(); writeQueue=[]; saving=null; visibleStatus(); return; }
    orders.sort(ascending);
    const owner = new Map();
    let maximum = 0;
    const unassigned = [];
    const updatedMap = new Map();
    for (const order of orders) {
      const n = num(order.saleSequence);
      if (n && !owner.has(n)) { owner.set(n, order._id); updatedMap.set(order._id,n); maximum = Math.max(maximum,n); }
      else unassigned.push(order);
    }
    // En la primera ejecución (sin códigos anteriores) se asigna 1,2,3…
    // de más antiguo a más reciente. Posteriormente, se respetan los emitidos.
    const wanted = [];
    for (const order of unassigned) {
      maximum++;
      if (maximum > MAX_NUMBER) { migrationError='Límite de numeración alcanzado'; break; }
      updatedMap.set(order._id, maximum);
      wanted.push({id:order._id,n:maximum});
    }
    for (const order of orders) {
      const n = updatedMap.get(order._id);
      if (n && order.saleCode !== format(n) && !wanted.some(w => w.id === order._id)) {
        wanted.push({id:order._id,n});
      }
    }
    codeById.clear();
    for (const [id,n] of updatedMap) codeById.set(id,n);
    // Evita reiniciar una migración en curso si Firestore devuelve una lectura atrasada.
    const pending = new Map(writeQueue.map(w => [w.id,w]));
    if (saving) pending.set(saving.id, saving);
    for (const w of wanted) if (!pending.has(w.id)) pending.set(w.id,w);
    writeQueue = [...pending.values()].filter(w => !saving || w.id !== saving.id);
    draw();
    processNext();
  }
  function handleEvent(event, data, previous) {
    if (event === 'saved:orders' && saving && String(data?.id) === saving.id) {
      saving = null;
      if (!writeQueue.length) {
        visibleStatus();
        // Confirmar que los códigos quedaron persistidos en el servidor.
        setTimeout(() => { try { window.Native.list('orders'); } catch(e) {} }, 250);
      } else processNext();
      return;
    }
    if (event === 'error' && saving) {
      migrationError = String(data?.message || 'Error de sincronización');
      writeQueue = [];
      saving = null;
      visibleStatus();
      if (typeof window.toast === 'function') window.toast('No se completó la numeración; verifica Firebase.');
      return;
    }
    previous(event, data);
    if (event === 'list:orders') {
      migrationError = '';
      reconcile();
    }
  }
  function install() {
    if (started || !window.NativeEvents?.receive) return;
    started = true;
    const original = window.NativeEvents.receive.bind(window.NativeEvents);
    window.NativeEvents.receive = (event, data) => handleEvent(event,data,original);
    window.orderCodeV116 = code;
    try { orderCodeV116 = code; } catch(e) {}
    window.saleCodeV126 = code;
    window.saleCodeV165 = code;
    // Mostrar el nuevo correlativo también en la búsqueda comercial.
    const input = document.getElementById('orderSearch');
    if (input) input.placeholder='Buscar cliente o código VTA-11M';
    visibleStatus();
  }
  window.MedicalSales165 = { format, code, reconcile, getStatus: () => ({pending:writeQueue.length + (saving?1:0), error:migrationError, count:lastCount}) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();

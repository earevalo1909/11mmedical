/* 11M Medical Gestión v1.60 — navegación con historial y botón Atrás nativo.
 * No se modifican datos, colecciones ni comprobantes.
 * MainActivity.onBackPressed() debe invocar window.MedicalUI160.back().
 */
(function () {
 'use strict';
 const historyStack = [];
 let current = 'home';
 let restoring = false;
 const MAX_HISTORY = 60;
 const routeOf = () => {
   const page = (typeof state !== 'undefined' && state?.page) || 'home';
   if (page !== 'more') return page;
   const content = document.getElementById('moreContent');
   if (!content || content.classList.contains('hide')) return 'more';
   const pane = content.querySelector('.more-pane:not(.hide)');
   return pane ? 'more:' + pane.id.replace('more-', '') : 'more';
 };
 function moneyIcon(page) {
   const quick = document.getElementById('quickMoney');
   if (quick) quick.classList.toggle('hide', !['home', 'orders'].includes(page));
   const fab = document.getElementById('fab');
   if (fab) { fab.style.display = 'none'; fab.setAttribute('aria-hidden', 'true'); fab.setAttribute('tabindex', '-1'); fab.disabled = true; }
 }
 function track(next) {
   if (!next || current === next) return;
   if (!restoring && document.getElementById('appScreen') && !document.getElementById('appScreen').classList.contains('hide')) {
     historyStack.push(current);
     if (historyStack.length > MAX_HISTORY) historyStack.shift();
   }
   current = next;
 }
 function install() {
   if (window.MedicalUI160 || typeof window.go !== 'function') return;
   current = routeOf();
   const nativeGo = window.go;
   window.go = function (page, ...args) {
     track(page);
     const result = nativeGo.call(this, page, ...args);
     moneyIcon(page);
     return result;
   };
   if (typeof window.goAllies === 'function') {
     const originalAllies = window.goAllies;
     window.goAllies = function (...args) {
       track('allies');
       const result = originalAllies.apply(this, args);
       moneyIcon('allies');
       return result;
     };
   }
   if (typeof window.openMoreSection === 'function') {
     const originalMore = window.openMoreSection;
     window.openMoreSection = function (name, ...args) {
       track('more:' + name);
       const result = originalMore.call(this, name, ...args);
       moneyIcon('more');
       return result;
     };
   }
   if (typeof window.backMoreMenu === 'function') {
     const oldBackMore = window.backMoreMenu;
     window.backMoreMenu = function (...args) {
       track('more');
       return oldBackMore.apply(this, args);
     };
   }
   function restore(route) {
     if (route.startsWith('more:')) {
       const section = route.substring(5);
       window.MedicalUI158?.go('more');
       window.openMoreSection?.(section);
     } else if (route === 'allies') {
       window.goAllies?.();
     } else if (route === 'catalogoDetalle') {
       // El detalle conserva su producto seleccionado en el módulo de catálogo.
       window.MedicalUI158?.go(route);
     } else {
       if (window.MedicalUI158?.go) window.MedicalUI158.go(route);
       else window.go(route);
     }
   }
   function back() {
     const modalRoot = document.getElementById('modalRoot');
     if (modalRoot && modalRoot.querySelector('.modalwrap')) {
       window.closeModal?.();
       return true;
     }
     const drawer = document.getElementById('ui156Nav');
     if (drawer && (drawer.classList.contains('open') || drawer.classList.contains('active'))) {
       window.MedicalUI156?.toggle(false);
       return true;
     }
     const target = historyStack.pop();
     if (target) {
       restoring = true;
       try { restore(target); current = target; } finally { restoring = false; }
     } else if (current !== 'home') {
       restoring = true;
       try { restore('home'); current = 'home'; } finally { restoring = false; }
     } else {
       return false; // En Inicio: solicitar confirmación nativa para salir.
     }
     moneyIcon(routeOf());
     return true; // Navegación consumida: regresar sin cerrar la Activity.
   }
   window.MedicalUI160 = { back, canBack: () => historyStack.length > 0 || routeOf() !== 'home', historyLength: () => historyStack.length };
   moneyIcon(current);
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
 else install();
})();

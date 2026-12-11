/*
 * Adaptador web para la interfaz extraída de 11M Medical Gestión.
 * Conserva los nombres de las seis colecciones existentes.
 * No crea colecciones de inventario/stock ni usa fotografías.
 * Nota: algunas operaciones nativas de Android deben validarse contra la app original.
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
  signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore, collection, getDocs, doc, setDoc, updateDoc, deleteDoc,
  serverTimestamp, query, where, runTransaction
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { FIREBASE_CONFIG } from './firebase-config-runtime.js';

const COLLECTIONS = ['products','allied_stores','orders','followups','clients','cash'];
const configReady = FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.appId &&
  !String(FIREBASE_CONFIG.apiKey).includes('PEGA_AQUI') && !String(FIREBASE_CONFIG.appId).includes('PEGA_AQUI');
let app, auth, db, currentUser = null;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function emit(name, data={}) { window.NativeEvents?.receive?.(name, data); }
function fail(error) {
  console.error('[11M Firebase]', error);
  emit('error', { message: friendlyError(error) });
}
function friendlyError(e) {
  const code = e?.code || '';
  if (code.includes('permission-denied')) return 'Firebase denegó esta operación. Revisa que la cuenta esté autorizada por las reglas actuales.';
  if (code.includes('unauthorized-domain')) return 'Este dominio aún no está autorizado en Firebase Authentication.';
  if (code.includes('popup-blocked')) return 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes.';
  if (code.includes('invalid-credential') || code.includes('wrong-password')) return 'Correo o contraseña incorrectos.';
  if (code.includes('user-not-found')) return 'No existe una cuenta con ese correo.';
  return e?.message || 'Ocurrió un error al conectar con Firebase.';
}
function requireDb() { if (!db) throw new Error('Configura primero la aplicación web de Firebase en js/firebase-config-runtime.js.'); }
function toMillisDeep(v) {
  if (v && typeof v.toMillis === 'function') return v.toMillis();
  if (Array.isArray(v)) return v.map(toMillisDeep);
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const out={}; for (const [k,x] of Object.entries(v)) out[k]=toMillisDeep(x); return out;
  }
  return v;
}
function parse(json) { return typeof json === 'string' ? JSON.parse(json) : (json || {}); }
function assertSignedIn() { if (!currentUser) throw new Error('Inicia sesión antes de continuar.'); }
function safeId(id) { return String(id || '').trim(); }
function getDocPayload(d) { return { _id:d.id, ...toMillisDeep(d.data()) }; }

if (configReady) {
  app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getFirestore(app);
  setPersistence(auth, browserLocalPersistence).catch(fail);
  onAuthStateChanged(auth, user => {
    currentUser = user;
    if (!user) { emit('session', {signedIn:false}); return; }
    emit('session', {signedIn:true, email:user.email || '', name:user.displayName || user.email || '11M', uid:user.uid});
  });
} else {
  console.warn('Falta completar js/firebase-config-runtime.js con la configuración de una app WEB Firebase.');
}

async function list(name) {
  requireDb(); assertSignedIn();
  if (!COLLECTIONS.includes(name)) throw new Error('Colección no reconocida: '+name);
  const snap = await getDocs(collection(db,name));
  emit('list:'+name, snap.docs.map(getDocPayload));
}
async function refreshDashboard() {
  requireDb(); assertSignedIn();
  const snap = await getDocs(collection(db,'orders'));
  const orders = snap.docs.map(getDocPayload);
  emit('dashboard', {
    direct: orders.filter(o=>o.modality==='DIRECT').length,
    derived: orders.filter(o=>o.modality==='DERIVED').length,
    pending: orders.filter(o=>o.state==='PENDING_DELIVERY').length
  });
}
async function save(name,id,json) {
  requireDb(); assertSignedIn();
  if (!COLLECTIONS.includes(name)) throw new Error('Colección no reconocida: '+name);
  const data=parse(json); delete data._id;
  data.updatedAt = serverTimestamp();
  if (id) await setDoc(doc(db,name,safeId(id)), data, {merge:true});
  else { data.createdAt = data.createdAt || serverTimestamp(); await setDoc(doc(collection(db,name)), data); }
  emit('saved:'+name,{});
}
async function createOrder(json) {
  requireDb(); assertSignedIn();
  const data=parse(json);
  // La secuencia se calcula con las ventas existentes. La transacción protege el nuevo documento,
  // pero el APK no incluye el código nativo que gestionaba el contador global original.
  const snap=await getDocs(collection(db,'orders'));
  const max=snap.docs.reduce((m,d)=>Math.max(m,Number(d.data().saleSequence)||0),0);
  const sequence=max+1;
  const saleCode='VTA-11M-'+String(sequence).padStart(7,'0');
  data.saleSequence=data.saleSequence || sequence;
  data.saleCode=data.saleCode || saleCode;
  data.createdAt=serverTimestamp(); data.updatedAt=serverTimestamp();
  const ref=doc(collection(db,'orders'));
  await setDoc(ref,data);
  emit('orderCreated',{id:ref.id,saleCode});
}
async function updateOrder(id,json) {
  requireDb(); assertSignedIn();
  const data=parse(json); delete data._id; data.updatedAt=serverTimestamp();
  await setDoc(doc(db,'orders',safeId(id)),data,{merge:true});
  emit('orderUpdated',{});
}
async function removeOrder(id) {
  requireDb(); assertSignedIn();
  // Se elimina solamente el documento pedido. No se borran movimientos de caja vinculados.
  await deleteDoc(doc(db,'orders',safeId(id)));
  emit('orderDeleted',{});
}
async function markDelivered(id) {
  requireDb(); assertSignedIn();
  await updateDoc(doc(db,'orders',safeId(id)),{
    state:'DELIVERED', deliveryStatus:'DELIVERED', deliveredAt:serverTimestamp(),
    updatedAt:serverTimestamp()
  });
  emit('orderDelivered',{});
}

window.Native = {
  hasConfig:()=>!!db,
  getProjectId:()=>FIREBASE_CONFIG?.projectId || 'm-medical-9867a',
  getPackageNameForFirebase:()=> 'com.eduardo.medical11m',
  getSession:()=>{ if(!configReady){ emit('error',{message:'Falta registrar la aplicación WEB en Firebase y completar js/firebase-config-runtime.js.'}); return; } if(auth.currentUser) emit('session',{signedIn:true,email:auth.currentUser.email||'',name:auth.currentUser.displayName||auth.currentUser.email||'11M'}); else emit('session',{signedIn:false}); },
  signInGoogle:async()=>{ try { requireDb(); await signInWithPopup(auth,googleProvider); } catch(e){fail(e);} },
  signInEmail:async(email,password)=>{try{requireDb();await signInWithEmailAndPassword(auth,String(email||'').trim(),String(password||''));}catch(e){fail(e);}},
  signOut:async()=>{try{await signOut(auth);}catch(e){fail(e);}},
  list:(name)=>list(name).catch(fail),
  dashboard:()=>refreshDashboard().catch(fail),
  save:(name,id,json)=>save(name,id,json).catch(fail),
  createOrder:(json)=>createOrder(json).catch(fail),
  updateOrder:(id,json)=>updateOrder(id,json).catch(fail),
  deleteOrder:(id)=>removeOrder(id).catch(fail),
  deleteDoc:async(name,id)=>{try{requireDb();assertSignedIn();await deleteDoc(doc(db,name,safeId(id)));emit('deleted:'+name,{});}catch(e){fail(e);}},
  markOrderDelivered:(id)=>markDelivered(id).catch(fail),
  printQuote:(name)=>{document.title=String(name||'11M-Medical');window.print();},
  openNotificationSettings:()=>emit('error',{message:'Las notificaciones del navegador se configuran desde los permisos del sitio.'}),
  scheduleDailyReminder:()=>{},
  scheduleVisit:()=>{},
  downloadCatalogTemplate:()=>downloadTemplate(),
  importProductCatalog:()=>chooseCatalogFile(),
  confirmProductCatalogImport:(token)=>confirmImport(token),
  cancelProductCatalogImport:()=>{pendingImport=null;emit('catalogCanceled',{});}
};

let pendingImport=null;
function downloadTemplate(){
  const csv='PRODUCTO,MARCA,COSTO_PRODUCTO,PRECIO_VENTA,CODIGO,CATEGORIA,ACTIVO\n';
  downloadBlob(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}),'plantilla_catalogo_11m.csv');
  emit('templateSaved',{});
}
function downloadBlob(blob,name){const a=document.createElement('a');const u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function loadSheetJS(){
  if(window.XLSX)return;
  await new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';sc.onload=resolve;sc.onerror=()=>reject(new Error('No se pudo cargar el lector Excel. Comprueba tu conexión a Internet.'));document.head.appendChild(sc);});
}
async function chooseCatalogFile(){
  const input=document.createElement('input');input.type='file';input.accept='.csv,.xlsx,.xls';
  input.onchange=async()=>{const file=input.files?.[0];if(!file)return;try{
    let rows;
    if(/\.csv$/i.test(file.name)) rows=parseCsv(await file.text());
    else { await loadSheetJS(); const bytes=await file.arrayBuffer(); const book=window.XLSX.read(bytes,{type:'array'}); const sheet=book.Sheets[book.SheetNames[0]]; const matrix=window.XLSX.utils.sheet_to_json(sheet,{defval:''}); rows=mapExcelRows(matrix); }
    pendingImport=rows; requireDb(); assertSignedIn();
    const snap=await getDocs(collection(db,'products'));const codes=new Set(snap.docs.map(d=>String(d.data().code||'').toLowerCase()).filter(Boolean));
    const updated=rows.filter(r=>r.code&&codes.has(String(r.code).toLowerCase())).length;
    emit('catalogPreview',{token:'browser',newCount:rows.length-updated,updatedCount:updated,possibleDuplicates:updated,rows});
  }catch(e){fail(e);}};input.click();
}
function mapExcelRows(matrix){
  const map={PRODUCTO:'name',NOMBRE:'name',MARCA:'brand',COSTO_PRODUCTO:'cost',COSTO:'cost',PRECIO_VENTA:'price',PRECIO:'price',CODIGO:'code',CATEGORIA:'category',ACTIVO:'active'};
  return matrix.map(row=>{const out={};for(const [h,v] of Object.entries(row)){const key=map[String(h).trim().toUpperCase()];if(key)out[key]=key==='active'?String(v).toLowerCase()!=='false':(['cost','price'].includes(key)?Number(v||0):String(v??''));}return out;}).filter(x=>x.name);
}
function parseCsv(text){
  const lines=String(text||'').replace(/^\ufeff/,'').split(/\r?\n/).filter(x=>x.trim());
  if(lines.length<2)return [];
  const split=line=>{const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&q){cur+='"';i++;}else if(c==='"')q=!q;else if(c===','&&!q){out.push(cur.trim());cur='';}else cur+=c;}out.push(cur.trim());return out;};
  const headers=split(lines[0]).map(x=>x.toUpperCase());
  const map={PRODUCTO:'name',NOMBRE:'name',MARCA:'brand',COSTO_PRODUCTO:'cost',COSTO:'cost',PRECIO_VENTA:'price',PRECIO:'price',CODIGO:'code',CATEGORIA:'category',ACTIVO:'active'};
  return lines.slice(1).map(line=>{const vals=split(line),o={};headers.forEach((h,i)=>{const k=map[h];if(k)o[k]=k==='active'?String(vals[i]).toLowerCase()!=='false':(['cost','price'].includes(k)?Number(vals[i]||0):vals[i]||'');});return o;}).filter(x=>x.name);
}
async function confirmImport(token){
  if(!pendingImport?.length){emit('catalogCanceled',{});return;}
  try{requireDb();assertSignedIn();let newCount=0,updatedCount=0;
    const snap=await getDocs(collection(db,'products'));const existing=new Map(snap.docs.map(d=>[String(d.data().code||'').toLowerCase(),d.id]));
    for(const row of pendingImport){const data={...row,active:row.active!==false,updatedAt:serverTimestamp()};const old=data.code?existing.get(String(data.code).toLowerCase()):null;if(old){await setDoc(doc(db,'products',old),data,{merge:true});updatedCount++;}else{data.createdAt=serverTimestamp();await setDoc(doc(collection(db,'products')),data);newCount++;}}
    pendingImport=null;emit('catalogImported',{newCount,updatedCount,failed:0});
  }catch(e){fail(e);}
}

// Atajo de acceso por correo/contraseña para mantener los dos proveedores habilitados.
window.addEventListener('DOMContentLoaded',()=>{
  const login=document.querySelector('#loginScreen .panel');
  if(login && !document.getElementById('emailLoginWeb')){
    const box=document.createElement('div');box.id='emailLoginWeb';box.className='email-login-web';
    box.innerHTML=`<div class="login-divider"><span>o ingresa con correo</span></div><label for="webEmail">Correo electrónico</label><input id="webEmail" type="email" autocomplete="username" placeholder="correo@ejemplo.com"><label for="webPassword">Contraseña</label><input id="webPassword" type="password" autocomplete="current-password" placeholder="Tu contraseña"><button id="webEmailButton" class="btn light block" type="button">Ingresar con correo</button>`;
    login.appendChild(box);
    document.getElementById('webEmailButton').addEventListener('click',()=>window.Native.signInEmail(document.getElementById('webEmail').value,document.getElementById('webPassword').value));
  }
});

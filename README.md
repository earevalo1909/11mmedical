# 11M Medical Gestión — versión web para GitHub Pages

Esta carpeta contiene la interfaz web extraída del APK proporcionado y un adaptador inicial para Firebase Web SDK. Se conservaron los nombres de las colecciones existentes y las pantallas/lógica JavaScript que venían dentro del APK.

## Condiciones respetadas

- No se agrega control de stock.
- No se agrega gestión de fotografías.
- Se usan las colecciones existentes: `products`, `orders`, `clients`, `cash`, `followups`, `allied_stores`.
- Este proyecto no modifica las reglas de Firestore. No hay código que publique o cambie reglas.
- Firebase sigue siendo la base de datos; GitHub Pages solo publica la interfaz.

## Antes de publicar: configurar la app web Firebase

El APK solo contiene configuración Android de Firebase. Para navegador se necesita registrar una aplicación **Web** dentro del mismo proyecto `m-medical-9867a`.

1. Abre https://console.firebase.google.com/ y selecciona `m-medical-9867a`.
2. En Configuración del proyecto > General > Tus apps, pulsa `</>` para registrar una aplicación web. Ponle `11M Medical Web`.
3. No crees otro proyecto Firebase ni otra base de datos.
4. Copia el objeto `firebaseConfig` que Firebase muestra para esa aplicación web.
5. Abre `js/firebase-config.js` y reemplaza `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId` y `appId` con los valores exactos que te entrega Firebase. El `appId` web es obligatorio; no reutilices el appId Android.
6. En Authentication > Settings > Authorized domains agrega el dominio de GitHub Pages, por ejemplo `TUUSUARIO.github.io`. No cambies proveedores ni usuarios.
7. Mantén las reglas de Firestore exactamente como están. Si una cuenta puede iniciar sesión pero recibe `permission-denied`, significa que las reglas actuales no autorizan esa cuenta/operación; este proyecto no las altera.

`js/firebase-config.js` contiene configuración pública de cliente, no una contraseña ni una clave privada. Nunca subas archivos de cuentas de servicio, claves privadas o contraseñas.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo, por ejemplo `11m-medical-gestion`.
2. Sube **todo el contenido** de esta carpeta a la raíz del repositorio (incluidos `assets`, `pdfjs`, `css`, `js`, `manifest.json`, `sw.js`, `index.html` y `.nojekyll`).
3. En GitHub abre Settings > Pages.
4. En Build and deployment selecciona `Deploy from a branch`.
5. Selecciona `main` y `/ (root)`, guarda y espera la publicación.
6. Abre la URL que GitHub Pages te proporcione. La primera carga necesita Internet para Firebase y los recursos externos.

## Ejecutar localmente para pruebas

No abras `index.html` con doble clic (`file://`), porque los módulos de Firebase requieren un servidor HTTP/HTTPS. Puedes probarlo con VS Code Live Server o con:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000`.

## Alcance y validación pendiente (importante)

El APK incluye la interfaz HTML/JavaScript, pero las operaciones `Native.*` originales eran implementadas por un puente nativo Android que no está dentro de esos archivos web. El APK no entrega el código fuente Java/Kotlin de ese puente. Por eso no es técnicamente honesto afirmar que todas las reglas de negocio del Android quedaron reproducidas solo por extraer el APK.

El adaptador incluido conecta Authentication y Firestore y resuelve operaciones web básicas de lectura, guardado, edición, eliminación, panel, acceso Google/correo, impresión del navegador e importación de catálogo CSV/XLSX. Sin embargo, antes de usarlo con ventas reales hay que validar especialmente:

- `createOrder`: la secuencia `VTA-11M-...` se calcula leyendo las ventas existentes; debe probarse con dos usuarios simultáneos para descartar códigos duplicados.
- Alta/edición de ventas: la app Android puede crear o actualizar registros relacionados (clientes, caja, seguimientos) desde el puente nativo. Esa lógica no se puede confirmar desde el APK extraído y debe compararse con el comportamiento real antes de producción.
- `markOrderDelivered`: actualiza los estados y la fecha de entrega; cualquier liquidación/caja automática que hiciera Android debe verificarse.
- `deleteOrder`: elimina solo el documento de `orders`; no elimina movimientos de caja relacionados.
- Recordatorios/notificaciones Android y configuración nativa no tienen equivalente directo en navegador; las notificaciones web requieren permisos del navegador.
- PDF: el botón usa el diálogo de impresión del navegador; revisar el diseño de cada documento antes de emitirlo.

Por seguridad, no uses esta primera versión para registrar ventas reales hasta terminar esas pruebas con documentos de prueba y confirmar que los resultados coinciden con Android. No borres ni modifiques registros existentes durante las pruebas.

## Archivos originales

Los archivos `index.html`, `catalog-v155.*`, `delivery-v154.js`, `ui-v156` a `ui-v160`, `ui-v164.css`, `sales-sequence-v165.js`, `pdfjs` y el logo se conservaron desde los recursos del APK. `css/desktop-modern.css` adapta la presentación a pantallas de escritorio sin eliminar los módulos originales.

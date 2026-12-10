<div align="center">
  <img src="public/pwa-512x512.png" alt="AsistWord IESTPFFAA Logo" width="110" />
  <h1>AsistWord — Redactor y Formateador de PTAP y TAP (IESTPFFAA 2026)</h1>
  <p>
    <strong>Aplicación Web Progresiva (PWA) 100% Offline</strong> diseñada para automatizar la redacción,
    maquetación normativa (APA 7.ª edición + Guía Oficial IESTPFFAA Rímac 2026) y exportación limpia a
    <strong>Word (.docx)</strong>, <strong>PDF</strong> y respaldos portables <strong>.json</strong>.
  </p>
</div>

---

<div align="center">
  <img src="src/assets/images/capibara_escribiendo_rapido_1796890369976.jpg" alt="Capibara redactando rápido en AsistWord" width="220" />
  <img src="src/assets/images/capibara_uff_logre_1796890369841.jpg" alt="Capibara logrando su exportación PTAP y TAP" width="220" />
</div>

---
https://jhontorres15.github.io/AsistWord/
## ¿Qué es este software?

**AsistWord** es un procesador académico especializado e instalable (funciona en navegador y como aplicación de escritorio/móvil sin conexión a internet) creado para estudiantes del **Instituto de Educación Superior Tecnológico Público de las Fuerzas Armadas (IESTPFFAA — Sede Rímac)**.

Resuelve el problema más común al elaborar el **PTAP** (Perfil de Trabajo de Aplicación Profesional) y el **TAP** (Trabajo de Aplicación Profesional): perder horas peleando con márgenes, tipos de letra, sangrías, paginación mixta (romana en preliminares y arábiga en capítulos), tablas APA, numeración de figuras, citas en el texto y referencias bibliográficas con sangría francesa.

Todo el procesamiento ocurre **de manera local en tu equipo** (IndexedDB + Service Worker), sin depender de servidores externos ni cuentas obligatorias.

---

## Objetivo del Proyecto

### Objetivo General
Brindar una herramienta digital offline-first, intuitiva y estandarizada que permita a los estudiantes redactar, estructurar y exportar sus documentos **PTAP** y **TAP** cumpliendo automáticamente las reglas tipográficas y estructurales del **IESTPFFAA 2026** y las normas **APA 7.ª edición**.

### Objetivos Específicos
- **Automatizar el formato oficial A4:** papel A4, márgenes de 2,54 cm, fuente Arial 12 pt, interlineado 1,5, texto justificado y sangría de primera línea de 1,27 cm.
- **Separar el contenido del formato:** el estudiante se enfoca en investigar y redactar mientras la app genera índices, paginación romana/arábiga, tablas, figuras y referencias ordenadas alfabéticamente.
- **Garantizar trabajo 100 % sin conexión:** guardar automáticamente en `IndexedDB` del navegador e instalar la app en laptop o celular mediante PWA.
- **Acompañar al usuario paso a paso:** incluir tours interactivos con indicaciones visuales, ejemplos y auditoría de cumplimiento antes de exportar.

---

## Funcionalidades Principales

### 1. Modalidad PTAP (Perfil de Titulación — Secciones 1 al 12)
- **Datos generales e integrantes** (con carátula oficial IESTPFFAA).
- **Determinación del problema:** realidad problemática, problema general y problemas específicos.
- **Objetivos y justificación:** objetivo general, objetivos específicos (con banco de verbos) y justificación.
- **Descripción técnica:** alcance, propuesta tecnológica, tablas y figuras con numeración automática.
- **Cronograma interactivo:** tabla oficial por meses/semanas o carga de imagen de diagrama Gantt / MS Project.
- **Presupuesto detallado**, **Referencias APA 7**, **Firmas (Carta de Autorización y Declaración Jurada)** y **Anexos**.
- **Vista dividida A4 en vivo** sincronizada con el menú lateral.

### 2. Modalidad TAP (Trabajo Completo de 5 Capítulos)
- **Vista tipo Hoja Word A4 editable**, modo **Por secciones**, modo **Dividido** y **Vista previa A4** paginada en tiempo real.
- **Preliminares oficiales:** carátula, dedicatoria, agradecimientos, resumen, abstract, introducción e índices automáticos (contenido, tablas y figuras) con numeración romana.
- **Capítulos I al V + secciones personalizadas:** hasta 4 niveles jerárquicos (`3.4.3.6`), citas narrativas/parentéticas, citas largas en bloque, tablas APA, figuras/imágenes (incluso pegando capturas con `Ctrl + V`), gráficos estadísticos generados en canvas y apéndices (`Apéndice A`, `B`, `C`...).
- **Auditoría TAP y Referencias APA 7:** detección de citas faltantes, referencias huérfanas, enlaces poco confiables y ordenamiento alfabético con sangría francesa.
- **Importador de TAP desde PDF** para migrar avances previos hacia el editor.

### 3. Portabilidad, PWA y Guía Interactiva
- **Instalable en Laptop/PC y móvil (PWA):** desde la pantalla de inicio (*Landing Page*), aparece el botón **Instalar App** (y desaparece automáticamente una vez instalada, mostrando en el pie de página el uso real de almacenamiento local/RAM).
- **Guías interactivas paso a paso:** recorridos guiados sobre la interfaz real para aprender a crear tablas, insertar imágenes, citas APA, secciones, apéndices, cronogramas y más.
- **Exportación directa:** genera documentos `.docx` listos para Microsoft Word / LibreOffice, `.pdf` paginados y respaldos portables `.json`.

---

## Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Interfaz** | React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons |
| **Empaquetador y PWA** | Vite + `vite-plugin-pwa` (Workbox offline precaching) |
| **Almacenamiento Local** | IndexedDB (sin servidor ni base de datos externa) |
| **Exportación Word / PDF** | `docx`, `file-saver`, `jspdf`, `pdfjs-dist` |

---

## Cómo publicarlo en GitHub Pages (para usarlo y compartirlo por link sin descargar nada)

Este proyecto ya incluye el flujo automático **`.github/workflows/deploy-pages.yml`**, así que GitHub compila y publica la web gratis por ti:

1. **Crea un repositorio público en GitHub** (ejemplo: `asistword-iestpffaa`), **sin** marcar "Add a README" ni `.gitignore`.
2. **Sube solo el código fuente desde tu carpeta del proyecto** (sin `node_modules` ni `dist`, ya están ignorados en `.gitignore`):

```bash
git init
git add .
git commit -m "Versión inicial AsistWord PTAP y TAP IESTPFFAA 2026"
git branch -M main
git remote add origin https://github.com/jhontorres15/TU_REPOSITORIO.git
git push -u origin main
```

3. **Activa GitHub Pages una sola vez en tu repositorio:**
   - Entra a tu repositorio en GitHub → pestaña **Settings** (Configuración).
   - En el menú izquierdo entra a **Pages**.
   - En **Build and deployment → Source**, elige **GitHub Actions**.
4. **Espera ~1 minuto** en la pestaña **Actions** hasta que aparezca en verde ✅.
5. **¡Listo!** Tu aplicación quedará viva para que cualquiera la abra, la use y la instale en su laptop desde:
   `https://TU_USUARIO.github.io/TU_REPOSITORIO/`

Cada vez que hagas `git push` a `main`, GitHub actualizará automáticamente la página.

---

## Cómo ejecutarlo localmente (opcional para desarrollo)

Si deseas modificar el código en tu computadora:

```bash
# 1. Clonar el repositorio
git clone https://github.com/jhontorres15/TU_REPOSITORIO.git
cd TU_REPOSITORIO

# 2. Instalar dependencias (Node.js v18+)
npm install

# 3. Iniciar servidor local en http://localhost:3000
npm run dev
```

Otros comandos útiles: `npm run lint` (validar TypeScript), `npm run build` (generar `dist/`) y `npm run preview` (probar `dist/` localmente).

---

<div align="center">
  <img src="src/assets/images/meme_logro_tesis_1796887052778.jpg" alt="Logro de tesis AsistWord" width="220" />
  <p><em>Desarrollado para los estudiantes del programa de Análisis de Sistemas — IESTPFFAA (Sede Rímac, 2026).</em></p>
</div>

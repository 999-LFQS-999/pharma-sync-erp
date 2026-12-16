<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:090D16,45:0F172A,80:0284C7,100:00E5FF&height=210&section=header&text=PharmaSync%20ERP%20v2.0&fontSize=44&fontColor=F8FAFC&desc=ERP%20Farmac%C3%A9utico%20Dual-Mode%20%C2%B7%20RBAC%20por%20Ventanas%20%2B%20FEFO%20%2B%20WhatsApp&descSize=16&descColor=BAE6FD&animation=fadeIn" width="100%" alt="PharmaSync ERP v2 Header" />

<br />

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render%20Online-00E5FF?logo=render&logoColor=black&style=for-the-badge)](https://pharmasync-erp-showcase.onrender.com) [![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Router%20Lazy-61DAFB?logo=react&logoColor=black&style=for-the-badge)](https://react.dev/) [![Backend](https://img.shields.io/badge/API-Node.js%20%2B%20Express%20%2B%20JWT-339933?logo=nodedotjs&logoColor=white&style=for-the-badge)](server/src/app.js) [![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%2016%20FEFO-4169E1?logo=postgresql&logoColor=white&style=for-the-badge)](server/db/schema.sql) [![WhatsApp](https://img.shields.io/badge/Catalogo-Publico%20%2B%20WhatsApp-25D366?logo=whatsapp&logoColor=white&style=for-the-badge)](src/pages/PublicCatalogPage.jsx) [![Docker](https://img.shields.io/badge/Deploy-Render%20%2B%20Docker%20Compose-2496ED?logo=docker&logoColor=white&style=for-the-badge)](docker-compose.yml)

</div>

---

## 🎯 Resumen Ejecutivo

🌐 **Demo Interactiva en Vivo:** [https://pharmasync-erp-showcase.onrender.com](https://pharmasync-erp-showcase.onrender.com)

**PharmaSync ERP v2.0** evoluciona de prototipo modular a una arquitectura **Dual-Mode lista para demostrar en Render.com y operar en farmacia real**:

1. **Modo Vitrina Interactiva (`VITE_APP_MODE=showcase` · Render Static Site):** Portada comercial (`/`), vista técnica (`/arquitectura`) y lanzamiento en **1 clic hacia cada rol** usando `DemoAdapter` (`localStorage`) para evaluar permisos y flujos sin montar base de datos.
2. **Modo Producción (`VITE_APP_MODE=production` · Docker + PostgreSQL 16):** API REST en **`server/`** con **Node.js + Express**, autenticación **`JWT + bcryptjs`**, control **RBAC validado en servidor** y transacciones **`SELECT ... FOR UPDATE`** para asignación multi-lote **FEFO** (*First Expired, First Out*).
3. **Catálogo Público sin Login → WhatsApp (`/catalogo`):** Se eliminó el rol interno `Cliente`; cualquier paciente consulta existencias vigentes y precios reales, arma un carrito y genera el pedido formateado hacia el chat oficial de WhatsApp (`wa.me`).

---

## 🏗️ Arquitectura Dual y Ventanas Desacopladas por Rol

```mermaid
flowchart TD
    subgraph Public["Rutas Publicas (Sin Login)"]
        Landing["/ Vitrina Comercial + Selector de Rol"]
        Catalog["/catalogo Stock Vigente + Carrito WhatsApp"]
        Arch["/arquitectura Mapa RBAC + Esquema SQL"]
    end

    subgraph Workspaces["Workspaces Lazy-Loaded (React.lazy + ProtectedRoute)"]
        WAdmin["/admin Gerencia + Config + Audit Logs"]
        WPos["/pos Mostrador + Turnos Caja + Ticket 80mm"]
        WBilling["/facturacion Libro Facturas + Anulacion"]
        WPharm["/farmacia Semaforo FEFO + Magistral"]
        WWare["/almacen Lotes + Droguerias + Kardex"]
        WAcc["/contabilidad Solo Lectura Fiscal + Margenes"]
    end

    subgraph DataLayer["Patron Repository Dual"]
        Demo["DemoAdapter (localStorage Render Showcase)"]
        Api["ApiAdapter (REST + JWT Production)"]
        PG["Express + PostgreSQL 16 + FEFO SQL"]
        Api --> PG
    end

    Landing --> Workspaces
    Workspaces --> Demo
    Workspaces --> Api
    Catalog --> Demo
    Catalog --> Api

    classDef pub fill:#064E3B,stroke:#10B981,stroke-width:2px,color:#F8FAFC;
    classDef ws fill:#1E293B,stroke:#00E5FF,stroke-width:2px,color:#F8FAFC;
    classDef data fill:#311042,stroke:#A855F7,stroke-width:2px,color:#F8FAFC;

    class Landing,Catalog,Arch pub;
    class WAdmin,WPos,WBilling,WPharm,WWare,WAcc ws;
    class Demo,Api,PG data;
```

```mermaid
sequenceDiagram
    autonumber
    actor Cajero
    participant POS as /pos (PosWorkspace)
    participant API as Express /api/pos/sales (JWT + RBAC)
    participant PG as PostgreSQL (product_batches)

    Cajero->>POS: [F4] Cobrar venta (2x Ibuprofeno)
    POS->>API: POST /api/pos/sales (Bearer JWT)
    API->>API: requirePermission('pos:sell')
    API->>PG: BEGIN + SELECT ... WHERE expires_at >= CURRENT_DATE ORDER BY expires_at ASC FOR UPDATE
    PG-->>API: Lotes vigentes FEFO (omite lotes vencidos)
    API->>PG: Descuenta saldo + Inserta sale_items, invoices, stock_movements y audit_logs
    API-->>POS: COMMIT 201 + Invoice (lotes asignados)
    POS-->>Cajero: Abre comprobante termico 80mm listo para imprimir
```

---

## 🔐 Matriz RBAC de Ventanas Independientes

| Rol | Ruta | Qué Puede Hacer | Qué Tiene Bloqueado |
| :--- | :--- | :--- | :--- |
| **`admin`** | `/admin` | Dashboard ejecutivo, márgenes, configuración WhatsApp/sucursal, usuarios y `audit_logs` | Acceso total auditable |
| **`cajero`** | `/pos` | Apertura/arqueo de turno, cobro rápido (`F2`/`F4`), FEFO automático, cola offline, ticket `80mm` | Sin costos de compra, inventario maestro ni anulaciones |
| **`facturacion`** | `/facturacion` | Libro diario, reimpresión térmica, anulación auditable con motivo obligatorio y CSV | Sin compras, fórmulas magistrales ni usuarios |
| **`regente`** | `/farmacia` | Fichas clínicas, bandera de receta médica, semáforo `<30d`/`<90d` y Laboratorio Magistral | Sin márgenes contables, caja ni borrado de historial |
| **`almacen`** | `/almacen` | Recepción multi-lote, órdenes de compra, bajas sanitarias de vencidos y Kardex | Sin cobro POS, facturación ni arqueos |
| **`contador`** | `/contabilidad` | Débito IVA (13%), utilidad neta, arqueos por turno, márgenes por producto y CSV | **Solo lectura operativa** (no altera stock ni cobra) |

---

## 🧪 Pruebas Verificadas y Estructura Real

* `tests/core.test.js` (`node --test`): Aislamiento RBAC por workspace, algoritmo FEFO multi-lote (descarta lotes vencidos) y constructor de pedidos WhatsApp (**3/3 OK**).
* `server/tests/api.test.js` (`node --test`): Endpoints `/api/health`, `/api/public/catalog`, login `JWT + bcrypt`, y bloqueos HTTP `403 Forbidden` entre roles (**OK**).
* `npm run lint` (`0` errores) y `npm run build` con separación automática de chunks por workspace (`AdminWorkspace`, `PosWorkspace`, `BillingWorkspace`, `PharmacyWorkspace`, `WarehouseWorkspace`, `AccountingWorkspace`).

---

## 🚀 Cómo Ejecutar o Desplegar

### 1. Modo Vitrina Local (Sin Base de Datos)
```bash
git clone https://github.com/999-LFQS-999/pharma-sync-erp.git
cd pharma-sync-erp
npm install
npm run dev
```

### 2. Producción Completa con Docker (`PostgreSQL 16` + `Express API` + `Nginx`)
```bash
cp .env.example .env
cp server/.env.example server/.env
docker compose up --build -d
```
* Web lista en `http://localhost:8080` (`VITE_APP_MODE=production`).
* Credenciales iniciales de desarrollo en [seed.sql](server/db/seed.sql) (`admin`, `cajero`, `facturacion`, `regente`, `almacen`, `contador` / contraseña semilla `Pharma2026!`, rotar en producción).

### 3. Despliegue en Render.com (`render.yaml`)
1. Conecta este repositorio en Render mediante **New → Blueprint** usando [`render.yaml`](render.yaml).
2. Se desplegará el servicio estático **`pharmasync-erp-showcase`** con reescritura SPA (`/* -> /index.html`) lista para probar todos los roles y el catálogo WhatsApp al instante.

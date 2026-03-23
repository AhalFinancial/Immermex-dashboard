# Immermex Financial Dashboard

## What This Is

Dashboard financiero mensual para Immermex que replica todas las vistas del informe financiero actual (Overview, Resultados, Flujo de Efectivo, Estructura de Capital, Inventarios). Los datos se cargan manualmente via Excel estandarizado a Supabase, se almacenan de forma granular, y se presentan en un dashboard web con selector de escenario presupuestal. Reemplaza el proceso actual de reporteo basado en Excel.

## Core Value

El usuario puede subir su plantilla mensual y ver inmediatamente todas las métricas financieras del informe actual — con comparativas vs presupuesto y año anterior — sin tocar un Excel.

## Current Milestone: v1.1 Production & Macro Trends

**Goal:** Deploy the app online and add macroeconomic trend visualizations using existing external data infrastructure.

**Target features:**
- Production deployment to Railway (accessible via URL)
- Macroeconomic trend charts (Banxico FIX USD/MXN, FRED Brent/Gas historical trends)
- Macro trends integrated into dashboard and printable /report page

## Requirements

### Validated

- [x] Flujo de efectivo histórico e indicadores de liquidez/punto de equilibrio — Validated in Phase 07: cash-flow-liquidity
- [x] Estructura de capital: balance financiero, detalle pasivos, indicadores solvencia — Validated in Phase 08: capital-structure-balance-sheet

### Active

- [ ] Upload de plantilla Excel mensual (4 hojas: Balanza, Ventas, Inv Planta, Inv Fiscal)
- [ ] Parsing y validación de Excel (hojas requeridas, headers, tipos de dato, totales)
- [ ] Carga idempotente con versionado (detectar periodo, reemplazar/archivar versiones)
- [ ] Storage granular en Supabase (tablas de hechos + dimensiones)
- [ ] Catálogo contable mapeado (CSV seed para mapeo cuenta → categoría financiera)
- [ ] Overview ejecutivo con KPIs, semáforos, variaciones vs presupuesto y PY
- [ ] Insights automáticos tipo narrativa ("volumen -37% vs presupuesto")
- [ ] Resultados: Ventas TON/MXN YoY, Utilidad, Resultado financiero, Precio por kg, Rentabilidad
- [ ] Filtros: periodo, YTD/mensual, escenario presupuesto, cliente, familia, producto
- [ ] Charts: barras comparativas (Real vs Presupuesto vs PY), líneas acumuladas, waterfall, drill-down
- [ ] Flujo de efectivo histórico e indicadores de liquidez/punto de equilibrio
- [ ] Inventarios: inventario en planta + flujo proyectado GETTEL
- [ ] Selector de escenario presupuestal (Base/Optimista/Pesimista)
- [ ] Upload de presupuesto normalizado con múltiples escenarios
- [ ] Banxico API automática para FIX USD/MXN y tasas relevantes
- [ ] Inputs auxiliares (flujo de efectivo si no sale de balanza, proyección GETTEL)

### Out of Scope

- Auth multi-usuario / roles — solo un usuario, sin login complejo
- Mobile app — web-first, responsive suficiente
- ERP integration / carga automática — el trigger es upload manual
- Real-time data — los datos son mensuales, no necesita websockets
- Proyecciones predictivas / ML — el presupuesto es el forecast

## Context

**Dominio:** Immermex es una empresa de películas de polipropileno (BOPP) — compra, corta, y vende rollos. Importa materia prima (inventario fiscal/bonded warehouse) y vende a clientes industriales en México.

**Plantilla actual:** Excel con 4 hojas:
- **Balanza** (1,781 filas): Trial balance — Cuenta, Nombre, Saldo Deudor Inicial, Cargos, Abonos, Saldo Deudor Final
- **Ventas** (26,445 filas): Transacciones históricas desde 2018 — Cliente, Año, Mes, Código Producto, Nombre, Micrage, Medida, KGS, MXN, P.U.
- **Inv Planta** (4,481 filas): Inventario en planta — Código, Producto, Existencia, Unidad, Familia, Ancho
- **Inv Fiscal** (27 filas): Inventario fiscal/almacén fiscal — IMI, Material, Existencia, Unidad, Familia, Ancho, Proveedor

**Catálogo contable:** Parcial. Existe la balanza con cuentas pero el mapeo a categorías financieras (activo/pasivo/capital, liquidez, solvencia, resultado financiero) hay que construirlo. Se alimentará por CSV seed inicial.

**Informe actual:** Reporte mensual que cubre Overview, Resultados (ventas TON/MXN, utilidad, resultado financiero, precio por kg, rentabilidad), Flujo de Efectivo, Estructura de Capital, e Inventarios. El dashboard replica exactamente estas secciones.

**Datos Banxico necesarios:** FIX USD/MXN diario, tasas de referencia (TIIE, Cetes). Se consumen via API SIE de Banxico.

**GETTEL:** Proyección de flujo de inventario que probablemente requiere input auxiliar externo, no sale de las 4 hojas base. Se incluye en v1 pero alimentado por tabla auxiliar.

## Constraints

- **Tech stack**: Next.js + Recharts (frontend), Supabase (storage + DB), Railway (hosting)
- **Data source**: Upload manual de Excel estandarizado — no hay API de ERP
- **Single user**: Sin autenticación compleja, solo protección básica si acaso
- **Monthly cadence**: Los datos se actualizan mensualmente, no en tiempo real
- **Excel format**: La plantilla debe ser input limpio sin fórmulas — valores solamente
- **Account mapping**: Requiere catálogo contable mapeado para que Balance, Liquidez, Solvencia y PE funcionen

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Next.js + Recharts para frontend | Ecosistema React, charting flexible, SSR para performance | — Pending |
| Supabase como backend único | Storage + DB + API en un solo servicio, ya familiar | — Pending |
| Railway para hosting | Ya tiene cuenta, buen fit para Next.js + API routes | — Pending |
| Banxico API automática (no manual) | Elimina input manual de tipo de cambio, datos siempre frescos | — Pending |
| CSV seed para catálogo contable | Más rápido que UI dedicada, editable después | — Pending |
| Plantilla sin fórmulas | Excel es input, no motor de lógica — lógica vive en el código | — Pending |
| Carga idempotente con versionado | Permite re-subir sin duplicar, mantiene historial | — Pending |
| GETTEL via input auxiliar | No sale de las 4 hojas base, necesita tabla dedicada | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-22 after milestone v1.1 started*

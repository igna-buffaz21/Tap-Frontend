# Estadísticas de Luggo Box

Ruta protegida: `/panel/analytics`, accesible desde **Estadísticas** en el sidebar. El módulo consulta los cinco endpoints reales de `/analytics` con el cliente `apiRequest` y el token actualizado de Clerk. No modifica datos del backend ni calcula indicadores a partir de otras estadísticas.

## Archivos del módulo

| Archivo | Responsabilidad |
| --- | --- |
| `pages/analytics.page.tsx` | Composición del dashboard y contexto del negocio y sesión. |
| `analytics.types.ts` | Contratos de filtros y respuestas. |
| `analytics.service.ts` | GET de los cinco endpoints, sin body; límite 10 solo para productos. |
| `analytics-period.ts` | Validación, parámetros, fechas locales, semanas de lunes a domingo y navegación. |
| `analytics-format.ts` | Importes ARS, cantidades, duraciones, ejes y fechas de tooltips. |
| `analytics.config.ts` | Zona horaria del negocio y moneda existente en Luggo Box. |
| `analytics-query.ts` | Recursos compartidos en memoria, cancelación y deduplicación. |
| `use-analytics.ts` | Cinco consultas independientes y paralelas con claves por negocio, usuario, sesión, endpoint y filtros. |
| `components/period-filter.tsx` | Día, semana, mes y rango personalizado; los borradores no disparan consultas. |
| `components/kpi-section.tsx` | Seis tarjetas de indicadores generales. |
| `components/revenue-chart.tsx` | Evolución de facturación según la granularidad del backend. |
| `components/top-products-chart.tsx` | Diez productos ordenados por unidades, con importes originales en el tooltip. |
| `components/sales-by-hour-chart.tsx` | Las 24 franjas locales recibidas del backend. |
| `components/checkout-time-section.tsx` | Cinco estadísticas operativas, muestras y evolución sin conectar valores nulos. |
| `components/analytics-chart-card.tsx` | Estructura visual compartida y altura estable. |
| `components/analytics-feedback.tsx` | Estados de carga, error, vacío y ayuda accesible. |

Los componentes `card.tsx`, `chart.tsx`, `calendar.tsx` y `popover.tsx` de `src/components/ui` provienen del registro oficial shadcn, adaptados a la utilidad `cn` y al `Button` existentes. Las únicas dependencias directas nuevas son Recharts y React DayPicker. Se reutilizan Select, Button, Input, Label, Tooltip, Skeleton, Separator, Lucide y las variables del tema, sin cambiar el tema global. El módulo se carga mediante `lazy` para separar el código de los gráficos del resto del panel.

## Consultas y datos

- Los resultados permanecen únicamente durante la visita al dashboard; no hay almacenamiento persistente ni polling.
- Las suscripciones comparten consultas en curso, incluso en StrictMode. Se cancelan al cambiar filtros o abandonar el módulo. Cada clave aísla las respuestas para que una respuesta anterior no sobrescriba la selección actual.
- Volver a un período inicia una actualización. El botón global actualiza las cinco secciones y cada error permite reintentar únicamente su consulta.
- Un rango personalizado se aplica con **Aplicar rango**, únicamente si ambas fechas son válidas y `from <= to`. No se mezcla `date` con `from`/`to`.
- Los importes se conservan como strings; solo la serie de facturación añade un número para el gráfico. Los tooltips monetarios usan el importe original. No se calculan ingresos, promedios, percentiles ni ganancias en el frontend.
- Cero es un valor válido. `null` se muestra como `—`; los tiempos nulos son huecos en la serie. `sample_size` aporta el contexto de cada muestra.
- Los errores usan `errorMessage` del cliente compartido y mantienen el control de acceso de las rutas actuales.

## Zona horaria y límites de la integración

La respuesta actual de `/auth/me` proporciona `business_id`, pero no incluye configuración de zona horaria ni moneda por negocio. Se conserva ARS, que ya utiliza Luggo Box. `VITE_BUSINESS_TIME_ZONE` debe coincidir con la zona del backend; por defecto es `America/Argentina/Cordoba`. Está documentada en `.env.example`. Si una instalación atiende negocios con distintas zonas, habrá que obtener ese dato por negocio cuando el backend lo exponga.

El mes inicial se determina en esa zona, independientemente de la zona del navegador. Los timestamps horarios UTC se convierten a la zona del negocio. Las fechas `YYYY-MM-DD` y los meses `YYYY-MM` se tratan como fechas de calendario locales, sin conversiones a UTC. Los valores de `sales-by-hour.hour` no se convierten.

## Verificación

`tests/analytics.test.mjs` cubre contratos HTTP, filtros válidos e inválidos, paralelismo, nulos y ceros, formatos, cambios de mes/año, semanas, diferentes zonas del navegador, deduplicación, errores independientes, reintentos, cancelación y respuestas tardías.

Comandos: `npm test`, `npm run lint`, `npm run build` y `git diff --check`. Se verificó también en Chrome el módulo real con respuestas interceptadas: navegación, los cuatro filtros, calendario, selección de mes/año, rangos incompletos, actualización, reintentos, estados vacíos, viewport móvil y tema oscuro. La prueba autenticada contra un backend desplegado requiere una sesión válida; no se usan credenciales de prueba dentro del código de producción.

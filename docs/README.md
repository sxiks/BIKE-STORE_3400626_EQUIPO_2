# Documentación · Bike Store

> **Para qué sirve:** es el mapa de la documentación: qué leer en cada paso de una tarea y dónde buscar cuando tengas una duda.
> **Cuándo usarlo:** siempre que no sepas qué documento abrir.
> ← Volver al [README del proyecto](../README.md) · Términos desconocidos: [GLOSARIO](GLOSARIO.md)

## Cada tarea

Una tarea del sprint siempre sigue este ciclo. Cada paso enlaza al documento que lo explica.

| Paso | Qué haces | Documento |
|---|---|---|
| 0 | Tener el proyecto corriendo en tu PC (solo la primera vez, o tras un cambio de base de datos) | [GUIA_EJECUCION_LOCAL](GUIA_EJECUCION_LOCAL.md) |
| 1 | Elegir la tarea del sprint actual | [ROADMAP](ROADMAP.md#sprints) |
| 2 | Crear la rama desde `develop` actualizado | [CONTRIBUTING · ciclo diario](../CONTRIBUTING.md#4-ciclo-diario-de-una-tarea) |
| 3 | Pedirle a la IA la implementación con el prompt de la tarea | [Prompts Frontend](guias-prompts/GUIA_PROMPTS_FRONTEND.md) · [Prompts Backend](guias-prompts/GUIA_PROMPTS_BACKEND.md) |
| 4 | Revisar los endpoints y sus errores | [API_CONTRATOS](diseno-tecnico/API_CONTRATOS.md) |
| 5 | Respetar las capas al escribir código | [ARQUITECTURA](diseno-tecnico/ARQUITECTURA.md#2-regla-de-dependencia-obligatoria) |
| 6 | Probar el cambio: caja blanca (código y pruebas automáticas) y caja negra (pantallas y API) | [Guía de pruebas](pruebas/README.md) |
| 7 | Subir la rama y abrir el PR | [CONTRIBUTING · Pull Requests](../CONTRIBUTING.md#5-pull-requests) |
| 8 | Al cerrar el sprint, integrar `develop` en `main` | [CONTRIBUTING · cierre de sprint](../CONTRIBUTING.md#8-cierre-de-sprint) |

## Cuando tengas una duda

| Si tu duda es… | Ve a |
|---|---|
| Qué significa un término (rama, PR, middleware, trigger…) | [GLOSARIO](GLOSARIO.md) |
| Algo no arranca o da error al ejecutar | [GUIA_PRUEBAS_LOCALES · problemas frecuentes](pruebas/GUIA_PRUEBAS_LOCALES.md#4-problemas-frecuentes) |
| Qué responde un endpoint o qué significa un `code` de error | [API_CONTRATOS](diseno-tecnico/API_CONTRATOS.md) |
| En qué carpeta va un archivo o qué puede importar | [ARQUITECTURA](diseno-tecnico/ARQUITECTURA.md) |
| Qué tabla o columna guarda un dato | [MODELO_DATOS](diseno-tecnico/MODELO_DATOS.md) |
| Por qué el modelo de datos es como es | [JUSTIFICACION_MODELO_DATOS](diseno-tecnico/JUSTIFICACION_MODELO_DATOS.md) |
| Qué es una migración o cómo agregar una | [database/README](../database/README.md) |
| Por qué algo funciona así (una decisión ya tomada) | [ROADMAP · decisiones](ROADMAP.md#decisiones) |
| Cómo nombrar la rama o escribir el commit | [CONTRIBUTING](../CONTRIBUTING.md) |
| Qué dice el requerimiento original de un CU, RF o RNF | [requerimientos/](requerimientos/) |
| Si un requisito está cumplido y dónde está su código y su prueba | [MATRIZ_TRAZABILIDAD](requerimientos/MATRIZ_TRAZABILIDAD.md) |
| Qué probar después de un cambio, o cómo reportar un fallo | [pruebas/README](pruebas/README.md) |
| Cómo probar el carrito con los casos del instructor | [pruebas/CHECKLIST_CARRITO_INSTRUCTOR](pruebas/CHECKLIST_CARRITO_INSTRUCTOR.md) |
| De dónde salió el proyecto (fusión inicial) | [historico/FUSION_FASE_0](historico/FUSION_FASE_0.md) |

## Estructura de `docs/`

| Carpeta o archivo | Contenido |
|---|---|
| [GLOSARIO.md](GLOSARIO.md) | Términos técnicos del proyecto |
| [GUIA_EJECUCION_LOCAL.md](GUIA_EJECUCION_LOCAL.md) | Instalar requisitos y ejecutar el proyecto (Linux y Windows) |
| [ROADMAP.md](ROADMAP.md) | Sprints, tareas y decisiones |
| [diseno-tecnico/](diseno-tecnico/) | [ARQUITECTURA](diseno-tecnico/ARQUITECTURA.md), [API_CONTRATOS](diseno-tecnico/API_CONTRATOS.md), [MODELO_DATOS](diseno-tecnico/MODELO_DATOS.md), [JUSTIFICACION_MODELO_DATOS](diseno-tecnico/JUSTIFICACION_MODELO_DATOS.md) |
| [guias-prompts/](guias-prompts/) | [Prompts Frontend](guias-prompts/GUIA_PROMPTS_FRONTEND.md) y [Prompts Backend](guias-prompts/GUIA_PROMPTS_BACKEND.md) |
| [requerimientos/](requerimientos/) | Casos de uso CU-01 a CU-22 (PDF), requisitos funcionales RF-01 a RF-31 y no funcionales RNF-01 a RNF-12 (Word) y la [matriz de trazabilidad](requerimientos/MATRIZ_TRAZABILIDAD.md) |
| [pruebas/](pruebas/README.md) | [Guía de pruebas](pruebas/README.md): [caja blanca](pruebas/CAJA_BLANCA.md), caja negra del [frontend](pruebas/CAJA_NEGRA_FRONTEND.md) y del [backend](pruebas/CAJA_NEGRA_BACKEND.md), [pruebas locales y problemas frecuentes](pruebas/GUIA_PRUEBAS_LOCALES.md) y el [checklist del instructor](pruebas/CHECKLIST_CARRITO_INSTRUCTOR.md) |
| [historico/](historico/) | Documentos de fases cerradas |

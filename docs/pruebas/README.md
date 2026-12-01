# Guía de pruebas · Bike Store

> **Para qué sirve:** decidir qué probar después de un cambio y seguir las pruebas paso a paso, con casillas para marcar lo que ya comprobaste.
> **Cuándo usarla:** al terminar una tarea (antes del PR), al revisar el PR del otro integrante y antes de cada release.
> ← Volver al [índice de la documentación](../README.md) · Términos desconocidos: [GLOSARIO](../GLOSARIO.md)

**Requisito:** el proyecto corriendo como explica la [guía de ejecución local](../GUIA_EJECUCION_LOCAL.md).

## Qué hay en esta carpeta

| Archivo | Tipo de prueba | Qué contiene |
|---|---|---|
| [CAJA_BLANCA.md](CAJA_BLANCA.md) | Caja blanca, frontend y backend | Los 8 pasos para validar un cambio mirando el código: diff, reglas, caminos, lint y pruebas automáticas |
| [CAJA_NEGRA_FRONTEND.md](CAJA_NEGRA_FRONTEND.md) | Caja negra, interfaz | 30 recorridos por las pantallas, por caso de uso (FN-01 a FN-30) |
| [CAJA_NEGRA_BACKEND.md](CAJA_NEGRA_BACKEND.md) | Caja negra, API | 85 peticiones con `curl` y su respuesta esperada (BN-00 a BN-84) |
| [GUIA_PRUEBAS_LOCALES.md](GUIA_PRUEBAS_LOCALES.md) | Apoyo | Recuperación de contraseña, pago simulado, compra completa por API, problemas frecuentes y navegadores |
| [CHECKLIST_CARRITO_INSTRUCTOR.md](CHECKLIST_CARRITO_INSTRUCTOR.md) | Caja negra, carrito | Los 12 casos del instructor, sin cambios |

## Los tipos de prueba en un minuto

| | Caja blanca | Caja negra |
|---|---|---|
| **Pregunta** | ¿El código hace lo correcto en cada camino? | ¿El sistema responde lo que promete? |
| **Se mira** | El código: cada `if`, cada error | Solo entradas y salidas |
| **Quién la hace** | Quien escribió el cambio, y quien lo revisa | Cualquiera, sin conocer el código |
| **Cómo** | Lint y pruebas automáticas (`npm test`) | A mano: clics en la interfaz o `curl` a la API |
| **Si falla** | Dice dónde está el error | Dice qué está mal, no dónde |

Las dos se complementan: un fallo de caja negra se investiga con caja blanca, y termina en una prueba automática nueva para que no vuelva.

```mermaid
flowchart TD
    A[Terminé un cambio] --> B[Caja blanca: los 8 pasos]
    B --> C{¿Qué cambié?}
    C -->|Pantallas| D[Caja negra del frontend: las secciones del área]
    C -->|API o base de datos| E[Caja negra del backend: las secciones del área]
    C -->|Los dos| F[Las dos, del área]
    C -->|Solo documentación| G[Revisar enlaces y diagramas]
    D --> H{¿Todo en verde?}
    E --> H
    F --> H
    G --> I[Abrir el PR]
    H -->|Sí| I
    H -->|No| J[Reportar el caso y volver a caja blanca]
    J --> B
```

## Qué probar según lo que cambiaste

Siempre: los [8 pasos de caja blanca](CAJA_BLANCA.md#el-proceso-en-8-pasos). Además, según el área:

| Si cambiaste… | Caja negra del frontend | Caja negra del backend |
|---|---|---|
| Catálogo, filtros o detalle | Sección 1: FN-01 a FN-04 | Sección 2 |
| Carrito | Sección 1: FN-05 a FN-09 (incluye el checklist del instructor) | Sección 4 |
| Registro, sesión o recuperación | Sección 2 | Sección 1 |
| Checkout o pago | Sección 3 | Sección 5 |
| Usuarios del panel | FN-23 | Sección 6 |
| Productos, galería o categorías del panel | FN-20 a FN-22 | Sección 7 |
| Pedidos del panel | FN-24 | Sección 5 (BN-51) |
| Tablero o informes | FN-25 | Sección 8 |
| Permisos o rutas protegidas | Sección 5 | Sección 3 |
| Mensajes de error | Sección 6 | Sección 9 |
| Estilos o diseño | Sección 7 | — |
| Dependencias (`package-lock.json`) | Secciones 1 y 3 | Secciones 0 y 5 |

## Antes de abrir un PR

- [ ] Hice los [8 pasos de caja blanca](CAJA_BLANCA.md#el-proceso-en-8-pasos) y todo pasa.
- [ ] Hice los casos de caja negra del área, según la tabla de arriba.
- [ ] En "Cómo probarlo" del PR puse los IDs de los casos que corrí (por ejemplo, "FN-05 a FN-07, BN-30 a BN-40").

## Antes de una release

- [ ] Backend y frontend: lint, pruebas y build en verde, en un clon recién actualizado ([caja blanca, paso 8](CAJA_BLANCA.md#8-correr-todo-y-construir)).
- [ ] [Caja negra del backend](CAJA_NEGRA_BACKEND.md) completa.
- [ ] [Caja negra del frontend](CAJA_NEGRA_FRONTEND.md) completa, incluido el [checklist del instructor](CHECKLIST_CARRITO_INSTRUCTOR.md).
- [ ] [Navegadores](GUIA_PRUEBAS_LOCALES.md#5-navegadores-de-prueba-rnf-09): Chrome, Edge y Firefox, con las versiones anotadas en el PR de la release.

## Cómo reportar un fallo

Escríbelo en el PR o en el grupo con esta forma:

```text
Caso: BN-78 (o FN-16)
Rama y commit: fix/... (git log --oneline -1)
Pasos o comando: ...
Esperado: 400 "El campo desde debe tener formato AAAA-MM-DD"
Obtenido: 500 "No pudimos completar la operación..."
Evidencia: captura, o el error de la consola del navegador o de la terminal de la API
```

Un caso que falla se convierte en una prueba automática en el PR que lo arregla ([caja blanca, pasos 6 y 7](CAJA_BLANCA.md#6-escribir-o-ajustar-una-prueba-por-cada-camino-nuevo)).

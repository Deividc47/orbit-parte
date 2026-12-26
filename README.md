# Orbit Parte

## Piloto web 1.0

[Probar en español](https://orbit-parte-dc.vercel.app/?lang=es) · [English demo](https://orbit-parte-dc.vercel.app/?lang=en) · [Usar en el expediente de Orbi Suite](https://orbi-suite-dc.vercel.app/tools/orbit-parte/?lang=es)

Revisa las frases resaltadas para comprobar equipo, incidencia y trabajo pendiente. Prueba el ejemplo con dos equipos para ver cuándo se necesita aclaración. La demo web usa reglas. El motor de IA opcional sigue disponible en local.

Usa datos ficticios. Cada dominio guarda sus propios resultados en el navegador. Para reunir los seis resúmenes y descargar el expediente JSON, abre la herramienta dentro de Orbi Suite.

Compila con Node.js 22.23.4, `npm ci` y `npm run build:web`. Publica únicamente `dist-web/`. Para comprobar las reglas, ejecuta `npm test`. La guía de abajo describe la instalación local completa.

![Piloto web de Orbit Parte](docs/web-1-es.png)

[![GitHub Actions](https://github.com/Deividc47/orbit-parte/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Deividc47/orbit-parte/actions/workflows/check.yml) · [English](README.en.md) · [Probar la demo](#probar-la-demo) · [Evaluación](docs/aceptacion.md) · [Vista móvil](docs/img/parte-movil.png)

**Partes de servicio técnico con IA local para equipos de climatización.** Al terminar una visita, el técnico pega sus apuntes en español y verifica el equipo, la incidencia y el trabajo pendiente. Cada campo lo lleva a las palabras exactas que lo respaldan, incluso sin cobertura.

![Orbit Parte compara las reglas y Qwen. Al seleccionar el trabajo pendiente, se resalta «Queda revisar desagüe» en la nota original.](docs/img/parte.png)

## Una visita, dos decisiones distintas

> Queda revisar desagüe. Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.

**¿Qué queda por hacer?** Revisar el desagüe. El lavado del filtro ya se hizo. Si se elimina la primera frase, el sistema pide revisión. Si aparecen dos equipos con una sola avería, pide separar las notas. El técnico conserva la decisión final.

Orbit Parte es un módulo independiente de la suite Orbit, pensado para visitas de campo en República Dominicana. Funciona en el equipo del técnico después de la instalación inicial, sin claves de API ni servicios de inferencia externos.

## Qué aportó el modelo

Comparamos dos métodos sobre las mismas [25 notas sintéticas](eval/notes.json). Para acertar un parte, los tres campos debían coincidir con el texto y la posición de la [clave de evaluación](eval/key.json). Repetimos el ensayo en orden inverso.

| Método | Partes correctos por vuelta | Notas completas enviadas a revisión | Borradores indebidos en 10 casos dudosos | Latencia p95 |
| --- | ---: | ---: | ---: | ---: |
| Reglas en español | 2/25 | 23 | 0 | 0,18 ms |
| Qwen2.5 1.5B local | **25/25** | **0** | **0** | **768 ms** |

Las reglas pidieron revisión en 23 casos que Qwen resolvió. Esto mide la cobertura de esta plantilla concreta. Cuando los métodos discrepan, la interfaz sigue pidiendo revisión humana.

La primera versión, que seleccionaba frases en JSON, acertó 11/25 en otro lote. Ese lote pasó a desarrollo. Para evaluar el cambio a clasificación por fragmento se reservó una segunda muestra independiente. Los resultados de la tabla corresponden a esa muestra en un **Apple M1 Max de 64 GiB con Metal**. Con la red bloqueada, el modelo mantuvo los aciertos y registró un p95 de 849 ms. Falta medir el ahorro de tiempo en visitas reales. [Método, consumo y límites del ensayo](docs/aceptacion.md)

## Probar la demo

Con Git, Node.js 22.23.4 y npm 10.9.9, la ruta más rápida es probar las reglas sin descargar pesos.

```sh
git clone https://github.com/Deividc47/orbit-parte.git
cd orbit-parte
npm ci --omit=optional
npm start
```

Abre [127.0.0.1:4324](http://127.0.0.1:4324). **Modelo no disponible** es el estado esperado en esta instalación.

1. Elige **Visita completa** y pulsa **Preparar parte**. Selecciona **Trabajo pendiente** para localizar «Queda revisar desagüe».
2. Prueba **Sin pendiente** y **Dos equipos**. Comprueba el motivo de revisión en cada caso.
3. Edita la nota durante el cálculo o pulsa **Limpiar**. La interfaz descarta las respuestas anteriores.

### Activar Qwen

Detén el servidor. Con conexión, instala el motor y prepara [Qwen2.5-1.5B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9). La [descarga](scripts/model.mjs) verifica el tamaño y la huella SHA-256 antes de guardar los 1,12 GB en `.models/`.

```sh
npm ci --include=optional
npm run model
node scripts/smoke.mjs
npm start
```

Espera a **Modelo listo** y repite la visita. La aplicación usa Metal en Apple Silicon y solicita CPU en los demás sistemas. Requiere un binario compatible de `node-llama-cpp`. Si el motor se detiene o supera los 30 segundos, las reglas siguen disponibles. Para recuperar el motor, revisa la instalación, reinicia el servidor y recarga la pestaña.

## Cómo se construye un parte

| Etapa | Decisión técnica |
| --- | --- |
| [Segmentación](src/parts.mjs) | Conserva el texto original y las posiciones UTF-16. Distingue la coma de «12,000» del final de un fragmento. |
| [Reglas](src/rules.mjs) y [modelo](src/engine.mjs) | Las reglas identifican expresiones de servicio. Qwen puntúa cada fragmento como equipo, incidencia, pendiente u otro en un proceso separado, con contexto nuevo por nota. |
| [Validación](src/extract.mjs) | El servidor exige tres índices distintos y válidos. Reconstruye las citas desde el original y rechaza asignaciones dudosas o trabajo ya realizado. |
| [Revisión](public/app.mjs) | Cada selección resalta su fuente. Una cita puede ser literal y estar mal clasificada, por eso la persona revisa el borrador. |

El [servidor](src/http.mjs) escucha en `127.0.0.1`. **Norte** activa Parte, **Sur** activa varios módulos y **Este** lo tiene desactivado. Prueba `node server.mjs sur` o `node server.mjs este` con el servidor anterior detenido. Este responde 404. Cambiar de instalación invalida las pestañas anteriores.

Usa datos ficticios, un equipo por nota y una frase por dato. El límite es de 1.200 unidades UTF-16 y 24 fragmentos. Los perfiles simulan la selección comercial del módulo. El piloto carece de autenticación de producción, no conserva historial ni modifica órdenes.

## Una regresión que GitHub bloqueó

En la [prueba controlada #1](https://github.com/Deividc47/orbit-parte/pull/1) se retiró una validación. «Se cambió correa» pasó a figurar como tarea pendiente. [Fallaron tres pruebas](https://github.com/Deividc47/orbit-parte/actions/runs/50697574705/job/156438807508) y GitHub bloqueó la fusión. La propuesta se cerró sin incorporar el error. La [versión de referencia](https://github.com/Deividc47/orbit-parte/actions/runs/50697513434/job/156438622144) superó las 25 pruebas y los cuatro recorridos de Chromium.

El [control obligatorio de GitHub Actions](.github/workflows/check.yml) evalúa el contrato, las reglas y la interfaz en escritorio y móvil con un doble del motor. Para reproducirlo en local, ejecuta estos comandos tras la instalación.

```sh
npm test
npm run check
npx playwright install chromium
npm run test:ui
```

### Evaluación con pesos reales

Con la instalación completa y la demo detenida, ejecuta el recorrido real y guarda la medición ordinaria antes de repetirla con la red bloqueada.

```sh
npm run test:live
npm run bench
cp runs/real.json runs/real-sin-traza.json
npm run verify:offline
```

El umbral es de 22/25 partes correctos en cada vuelta, p95 de hasta 8 segundos y cero borradores indebidos en los diez controles. La verificación usa `sandbox-exec` en macOS. La ruta Linux requiere `unshare` y `strace` y está pendiente de validación en ese sistema. Los informes permanecen en `runs/`, fuera de Git. Los comandos `check`, `bench` y `verify:offline` devuelven `0` al cumplir su alcance, `1` ante una regresión o umbral incumplido y `2` si falta evidencia.

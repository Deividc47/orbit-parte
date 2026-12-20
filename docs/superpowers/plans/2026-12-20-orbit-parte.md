# Orbit Parte · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir una nota de climatización escrita en español en un borrador local con equipo, incidencia y trabajo pendiente, cada uno vinculado a su fragmento original.

**Architecture:** El servidor valida la instalación y conserva la nota solo durante la solicitud. Un extractor de reglas y un modelo local eligen fragmentos del mismo texto, y una validación común reconstruye las citas. El modelo vive en un proceso separado sin servicio HTTP y la evaluación se ejecuta fuera de la agenda del técnico.

**Tech Stack:** Node.js 22.23.4, npm 10.9.9, módulos ES, `node:http`, procesos por tuberías, HTML y CSS locales, Playwright 1.58.2, Qwen2.5-1.5B-Instruct Q4_K_M y `node-llama-cpp` 3.22.4 como candidatos de referencia.

---

[Diseño aprobado](../specs/2026-12-20-orbit-parte-design.md) · [Anexo de pruebas y referencias](2026-12-20-orbit-parte-anexo.md) · [Perfiles de la suite](https://github.com/Deividc47/orbit-garantia/blob/main/docs/transicion-orbit.md)

**Ejecución local · 20 de diciembre de 2026.** Las once tareas del piloto 08 se ejecutaron en la rama `codex/piloto-orbit-parte`. El [acta](../../aceptacion.md) recoge la revisión medida, los cambios respecto al anexo y las verificaciones. Las casillas indican el objetivo comprobado, aunque las pruebas se hayan agrupado de otra forma. Se usó Metal y aislamiento nativo de macOS. Las dos casillas de la ruta alternativa de Linux se dejan abiertas. No se publicó el repositorio.

## Qué se quiere aprender

La empresa ya puede llenar una visita a mano. El valor de Orbit Parte dependerá de cuánto trabajo de revisión ahorre en un equipo que pueda estar sin Internet. Para justificar el modelo hay que demostrar una mejora frente a reglas con casos emparejados, una espera aceptable y evidencia del uso local. Se medirá una tarea por nota y un equipo por parte.

**Ejemplo de apertura.** «Queda revisar desagüe. Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.»

| Campo | Fragmento esperado | Qué comprobar |
| --- | --- | --- |
| Equipo | Split de 12,000 BTU | Mantener los dígitos y la coma |
| Incidencia | Gotea por el frente | Reproducir el síntoma sin sugerir la causa |
| Trabajo pendiente | Queda revisar desagüe | Distinguirlo del lavado ya efectuado |

Retirar la primera frase exige revisión. Mencionar dos unidades con una sola avería exige separar las notas. Una nota vacía o superior a 1.200 unidades UTF-16 se rechaza antes del motor. Usar los ejemplos solo en desarrollo. El guion completo de 90 segundos se encuentra en el diseño.

## Ruta crítica y esfuerzo

| Hito | Tareas | Horas | Condición de salida |
| --- | --- | ---: | --- |
| A · Contrato y evidencia | 1–2 | 6 | Perfil cerrado y reserva de 25 notas sellada en Git |
| B · Referencia sin IA | 3–4 | 7 | Citas exactas, revisión y diez casos difíciles separados |
| C · Motor local | 5–6 | 9 | Pesos verificados, arranque sin descarga y primera inferencia real |
| D · Demo | 7–8 | 7 | Norte y Sur en 1360 y 390 px. Este devuelve 404 |
| E · Decisión | 9–10 | 9 | Evaluación emparejada, memoria y verificación de red con evidencia |
| F · Entrega | 11 | 2 | Reproducción limpia, documentación ES/EN y acta |
| **Total** | **11** | **40** | **Estimación de 34 a 46 horas de trabajo** |

La estimación incluye la revisión de los casos y los ensayos locales. Depende de tener un equipo con binario compatible y acceso a una sesión que pueda observar y bloquear la red. El tiempo de descarga y la espera por equipos prestados son variables. Si el binario no se carga, terminar reglas y web con el doble, pero marcar el hito C y el veredicto real pendientes. No ampliar el alcance con Ollama, otro modelo o servicios externos sin revisar la comparación.

## Contratos que deben mantenerse

- **Instalación.** Perfil v1 de servidor. Norte elige `parte`, Sur `repuesto`, `garantia`, `seguimiento`, `orden` y `parte`, Este solo `pliego`. Empresa fija hasta reinicio. No se modifican los repositorios anteriores. Un perfil local no sustituye autenticación de producción.
- **Entrada.** `POST /api/parte` acepta únicamente `{"method":"reglas","note":"…"}` o método `modelo`. El cliente envía `X-Orbit-Instance`, obtenido de `GET /api/config` al cargar. Límite de transporte de 8.192 bytes y límite de negocio de 1.200 unidades UTF-16. Origen y host exactos. Rechazar controles salvo tabulador y saltos de línea.
- **Segmentos.** Texto original inmutable, máximo 24 fragmentos. Se excluyen espacios de los extremos y delimitadores. Se conservan signos internos de cantidades. Las posiciones usan inicio inclusivo y fin exclusivo. Los IDs para el modelo parten de 1. Nunca localizar por primera coincidencia ni usar la cadena normalizada para la cita.
- **Propuesta.** Tres enteros distintos y válidos, o `null` donde no haya evidencia. Un borrador requiere los tres. El servidor reconstruye cada valor como `{text,start,end}`. Si una salida es dudosa, contiene claves extra, repite índices, se contradice o propone una tarea ya terminada, devolver revisión. Una instrucción ajena dentro de la nota se trata como texto sin autoridad. El motor no tiene herramientas.
- **Estados.** `borrador` muestra evidencia. `revision` explica qué debe revisar el técnico. `no_disponible` deja visible la vía de reglas. El resultado de un método no se sustituye por el de otro. Ninguna vía guarda, envía, diagnostica ni crea tareas. Limpiar o editar invalida resultados y peticiones visibles.
- **Privacidad.** Sin recursos remotos, fuentes externas, telemetría de la app, notas en URL, caché del navegador, historial o trazas de contenido. No crear copias automáticas. Verificar con un marcador ficticio que ninguna salida de diagnóstico, informe ni captura revele texto de entrada. Los ejemplos admitidos en Git son datos sintéticos explícitos de desarrollo y evaluación.
- **Separación de procesos.** El hijo comienza tras comprobar el perfil, carga los pesos por ruta fija y recibe fragmentos por stdin. Su stdout contiene solo el protocolo previsto. Un error, espera excesiva o salida inesperada invalida el resultado. El navegador puede seguir consultando las reglas. Reiniciar el servidor para recuperar un motor detenido.

## Reutilización y límites de dependencia

El [diseño](../specs/2026-12-20-orbit-parte-design.md) identifica los commits de referencia. Consultarlos en modo de lectura durante la ejecución.

| Origen | Aplicación aquí | Evitar |
| --- | --- | --- |
| Alcance AI y Alcance Voz | Límite de nota, revisión y descarte de datos inseguros | Persistir visitas, activar micrófono o enviar cotizaciones |
| Orbit API y Orbit Eval | Esquema de respuesta cerrado y comparación por ID | Importar credenciales, conversaciones o el lote anterior |
| Orbit Pliego y Orbit Garantía | Fuente visible, selección literal, origen local y respuestas atrasadas | Instalar lectores PDF o crear documentos |
| Orbit Repuesto y Orbit Garantía | Preparación explícita y verificación del artefacto | Usar E5 como generador o presuponer que se puede compartir su caché |
| Orbit Seguimiento y Orbit Orden | Perfiles, separación de ejecución y medición, datos privados fuera de Git | Escribir en SQLite, consultar órdenes o instalar un segundo servidor |

## Cómo preparar las 25 notas sin contaminar la prueba

La reserva es un entregable de la **tarea 2**. Las notas definitivas no se incluyen en el anexo. Así pueden ser inéditas frente a los ejemplos que orientan el desarrollo. La persona o sesión que anote recibe la consigna y el contrato de segmentación, sin consultar los ejemplos de la demo, las reglas candidatas ni predicciones. Preparar un segundo pase independiente de revisión de las citas antes de sellar.

| IDs | Cantidad | Variación principal |
| --- | ---: | --- |
| P01–P05 | 5 | Frases breves y orden convencional |
| P06–P10 | 5 | Pendiente al inicio o síntoma antes del equipo |
| P11–P15 | 5 | Abreviaturas, tildes omitidas y giros locales dominicanos |
| P16–P20 | 5 | Trabajo ya realizado junto a una única tarea pendiente explícita |
| P21–P25 | 5 | Ruido de contexto, cantidades, distintos separadores y puntuación |

- [x] Escribir `eval/notes.json` como un arreglo de objetos con `id` y `note`. Una sola unidad, síntoma inequívoco y tarea futura identificable en fragmentos distintos. Permitir contexto irrelevante y tareas realizadas. Evitar nombres, teléfonos, direcciones y matrículas reales.
- [x] Anotar `eval/key.json` como objeto por ID. Cada campo contiene posición inicial y texto completo. La clave se obtiene del original, sin usar `split`, reglas ni modelo. Comparar los intervalos con un segundo pase. Si hay desacuerdo semántico, rehacer la nota antes de congelar.
- [x] Revisar distribución, unicidad, que se puedan citar tres intervalos no solapados y que ningún caso duplique ejemplos de desarrollo. Reservar una sesión de evaluación al final. Durante desarrollo usar solo controles y frases nuevas ajenas a la reserva.
- [x] Versionar entradas, clave y manifiesto en el mismo commit. Si se inspeccionan los fallos para ajustar un método, etiquetar ese lote como conocido y crear otra reserva antes de reclamar resultados en casos inéditos.

**Ejemplo de formato, excluido del lote.** Para «Split. Gotea. Falta volver.» las posiciones iniciales son 0, 7 y 14. El ID `D00` solo sirve para revisar el formato. El lector de reserva lo rechaza.

```json
[{"id":"D00","note":"Split. Gotea. Falta volver."}]
```

```json
{"D00":{"equipo":{"start":0,"text":"Split"},"incidencia":{"start":7,"text":"Gotea"},"pendiente":{"start":14,"text":"Falta volver"}}}
```

## Mapa de archivos previstos

Cada fila indica la responsabilidad de los archivos que se crearán y la prueba principal. El anexo incluye el contenido de referencia por ruta. Los datos reservados se elaboran con el protocolo anterior. El manifiesto y el archivo de bloqueo los generan sus comandos de preparación.

| Tarea | Crear | Pruebas |
| --- | --- | --- |
| 1 · Instalación y selección de módulos | `package.json`, `.gitignore`, `src/profile.mjs`, `package-lock.json` | `tests/profile.test.mjs` |
| 2 · Reservar muestra y clave antes de ajustar los métodos | `scripts/reserve.mjs`, `eval/notes.json`, `eval/key.json`, `eval/manifest.sha256` | `tests/reserve.test.mjs` |
| 3 · Segmentación, validación y procedencia literal | `src/parts.mjs` | `tests/parts.test.mjs` |
| 4 · Plantilla de reglas y casos que exigen revisión | `src/rules.mjs`, `src/extract.mjs`, `eval/doubts.mjs` | `tests/rules.test.mjs` |
| 5 · Preparar y verificar el modelo una sola vez | `src/weights.mjs`, `scripts/model.mjs` | `tests/weights.test.mjs` |
| 6 · Inferencia integrada sin servicio externo | `src/engine.mjs`, `scripts/worker.mjs`, `src/child.mjs`, `scripts/smoke.mjs` | `tests/engine.test.mjs`, `tests/fake.mjs` |
| 7 · Servidor local y separación por instalación | `src/http.mjs`, `server.mjs` | `tests/server.test.mjs` |
| 8 · Demo web con revisión y citas seleccionables | `public/index.html`, `public/style.css`, `public/app.mjs` | `tests/browser.mjs` |
| 9 · Evaluación emparejada, coste y consumo | `scripts/grade.mjs`, `scripts/check.mjs` | `tests/grade.test.mjs` |
| 10 · Acreditar funcionamiento sin red y evitar falsos positivos | `scripts/trace.mjs`, `scripts/offline.sh` | `tests/offline.test.mjs` |
| 11 · Guías, automatización y decisión comercial | `.github/workflows/check.yml`, `README.md`, `README.en.md` | `tests/release.test.mjs` |
| Cierre | `docs/aceptacion.md` y resúmenes locales ignorados en `runs/` | Ensayo negativo en copia temporal y aceptación real |

## Secuencia de trabajo para la futura implementación

- [x] Verificar `git status --short` vacío en la raíz de `orbit-parte`. Usar `git switch -c codex/piloto-orbit-parte` desde la revisión del plan. Conservar trabajo preexistente y no cambiar `main` durante el desarrollo.
- [x] Comprobar que los únicos archivos de origen son diseño y planificación. La primera prueba automatizada nace en la tarea 1. Revisar los comandos de cada bloque antes de ejecutarlos.

Cada tarea enlaza sus pruebas y archivos exactos. Las estimaciones incluyen preparación, iteraciones en pasos de pocos minutos y revisión. Para cada comportamiento, escribir una aserción, observar el fallo, realizar la mínima corrección y volver a probar. Un error de importación confirma que falta el componente. Una vez disponible la interfaz, provocar también el fallo de comportamiento antes de completarlo. No contar errores de entorno como evidencia de diseño.

### Tarea 1 · Instalación y selección de módulos · 2 h

Aislar la demo en su repositorio. Adaptar `src/profile.mjs` de Orbit Orden. El módulo debe apagarse antes de cargar el motor.

[Pruebas y archivos de referencia de la tarea 1](2026-12-20-orbit-parte-anexo.md#tarea-1)

Crear carpetas con `mkdir -p src scripts public tests eval .github/workflows`. Comprobar `node -v`, `npm -v` y la disponibilidad del puerto 4324. La instalación de reglas y CI omite el motor opcional. En la tarea 5 se prepara por separado la instalación con inferencia.

- [x] Escribir `tests/profile.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/profile.test.mjs`. **Fallo esperado.** Falta el módulo de perfiles. Con el primer perfil cargado, confirmar que un valor inválido no puede habilitar la demo.
- [x] Fijar las versiones de ejecución, las dependencias y los comandos en `package.json`.
- [x] Excluir pesos, informes, configuraciones y datos privados mediante `.gitignore`.
- [x] Resolver y validar la activación v1 en `src/profile.mjs`.
- [x] Ejecutar `npm install --package-lock-only && npm ci --omit=optional && npm test`. **Resultado esperado.** Perfil válido, desconocidos rechazados, Este desactivado. Incluir el archivo de bloqueo generado.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/profile.test.mjs package.json .gitignore src/profile.mjs package-lock.json
git diff --cached --check && git commit -m "chore: prepara instalación y perfiles de Orbit Parte"
```

### Tarea 2 · Reservar muestra y clave antes de ajustar los métodos · 4 h

Separar desarrollo, demostración y evaluación. Elaborar notas sintéticas nuevas por un proceso independiente de quien ajuste las expresiones o las instrucciones. No utilizar contenido de clientes ni pedir al modelo evaluado que redacte su propio examen.

[Pruebas y archivos de referencia de la tarea 2](2026-12-20-orbit-parte-anexo.md#tarea-2)

Completar los dos archivos manuales según el protocolo de muestreo del plan. Mantener la clave fuera del servidor. Generar el manifiesto una sola vez con archivos UTF-8 y saltos LF. Su huella ayuda a detectar cambios accidentales. Si una anotación se demuestra errónea, versionar el cambio y repetir ambas vías. No corregir etiquetas después de ver fallos para superar el umbral.

- [x] Escribir `tests/reserve.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/reserve.test.mjs`. **Fallo esperado.** El lector no existe. Después de cargarlo, una muestra insuficiente debe fallar.
- [x] Validar huellas, identificadores y límites de las citas en `scripts/reserve.mjs`.
- [x] Ejecutar `shasum -a 256 eval/notes.json eval/key.json > eval/manifest.sha256 && node --test tests/reserve.test.mjs`. **Resultado esperado.** 25 IDs diferentes y todas las citas localizables. El ensayo de alteración debe rechazar un cambio aun cuando siga siendo JSON válido.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/reserve.test.mjs scripts/reserve.mjs eval/notes.json eval/key.json eval/manifest.sha256
git diff --cached --check && git commit -m "test: reserva notas inéditas y clave de fragmentos antes del desarrollo"
```

### Tarea 3 · Segmentación, validación y procedencia literal · 4 h

Usar el mismo texto y los mismos intervalos para ambos métodos. Mantener el índice UTF-16 del navegador aun con saltos de línea o caracteres de dos unidades. Separar el error de entrada de una nota válida que necesita revisión.

[Pruebas y archivos de referencia de la tarea 3](2026-12-20-orbit-parte-anexo.md#tarea-3)

Contrato común de los ejemplos del anexo. El ID del fragmento comienza en 1. `start` es inclusivo y `end` exclusivo. Si dos hechos quedan en el mismo segmento, pedir separar frases en vez de recortar evidencia arbitrariamente. El detector de ambigüedad es conservador y se probará con expresiones compuestas como «split inverter» para evitar contar dos unidades por un adjetivo.

- [x] Escribir `tests/parts.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/parts.test.mjs`. **Fallo esperado.** Falta el segmentador. Verificar el fallo de elegir la primera coincidencia en una frase repetida.
- [x] Segmentar sin perder posiciones y validar propuestas en `src/parts.mjs`.
- [x] Ejecutar `node --test tests/parts.test.mjs && npm test`. **Resultado esperado.** Se conservan los números y la segunda ocurrencia seleccionada. Las referencias fuera de rango no producen campos inventados.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/parts.test.mjs src/parts.mjs
git diff --cached --check && git commit -m "feat: vincula cada campo con la posición original de su fragmento"
```

### Tarea 4 · Plantilla de reglas y casos que exigen revisión · 3 h

Definir una referencia comprensible para un técnico. Las tres clases usan señales distintas. No convertir una negación de síntoma como «no enfría» en una tarea resuelta. Congelar el vocabulario con los ejemplos de desarrollo antes de abrir los resultados reservados.

[Pruebas y archivos de referencia de la tarea 4](2026-12-20-orbit-parte-anexo.md#tarea-4)

Los controles no son muestras independientes de rendimiento. Mantener estos ejemplos visibles para desarrollo. Verificar además con el modelo que ninguna de estas diez notas se entregue completa. No contar una avería como revisión correcta.

- [x] Escribir `tests/rules.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/rules.test.mjs`. **Fallo esperado.** Falta el extractor. Confirmar que asignar una tarea realizada como pendiente hace fallar la prueba.
- [x] Definir las señales de la plantilla en `src/rules.mjs`.
- [x] Unificar los resultados de ambos métodos en `src/extract.mjs`.
- [x] Separar los diez casos difíciles en `eval/doubts.mjs`.
- [x] Ejecutar `node --test tests/rules.test.mjs && npm test`. **Resultado esperado.** Se obtienen tres campos con el equipo compuesto. Las diez notas de control producen revisión. Los errores de entrada se rechazan aparte.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/rules.test.mjs src/rules.mjs src/extract.mjs eval/doubts.mjs
git diff --cached --check && git commit -m "feat: establece reglas y abstención ante indicios contradictorios"
```

### Tarea 5 · Preparar y verificar el modelo una sola vez · 4 h

Fijar el archivo GGUF y el motor nativo. La descarga será una acción separada que no recibe una nota. Cargar archivos corruptos debe ser imposible. La demo normal nunca invoca al instalador.

[Pruebas y archivos de referencia de la tarea 5](2026-12-20-orbit-parte-anexo.md#tarea-5)

Para la ejecución futura, revisar la licencia y el espacio disponible antes de descargar. Confirmar la versión del paquete nativo y que existe un binario para el equipo. Si la instalación opcional es omitida por npm, `npm ls node-llama-cpp` debe impedir declarar éxito. El primer calentamiento lo completa la tarea 6. La prueba unitaria no descarga pesos.

- [x] Escribir `tests/weights.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/weights.test.mjs`. **Fallo esperado.** Falta la comprobación de integridad. Una comprobación que solo compare tamaños no debe pasar.
- [x] Fijar el archivo y comprobar su integridad en `src/weights.mjs`.
- [x] Implementar la preparación explícita y atómica en `scripts/model.mjs`.
- [x] Ejecutar `node --test tests/weights.test.mjs && npm ci --include=optional && npm ls node-llama-cpp && npm run model && npm run model`. **Resultado esperado.** La primera preparación obtiene y verifica el archivo. La segunda lo valida desde disco sin descargar. Ningún GGUF ni archivo parcial queda versionado.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/weights.test.mjs src/weights.mjs scripts/model.mjs
git diff --cached --check && git commit -m "feat: separa la descarga verificada de los pesos locales"
```

### Tarea 6 · Inferencia integrada sin servicio externo · 5 h

Cargar una vez los pesos en un hijo que solo habla por tuberías. Probar el contrato con un sustituto determinista y luego verificar que el modelo real responde. Distinguir una inferencia completa que se abstiene de una respuesta truncada o una interrupción.

[Pruebas y archivos de referencia de la tarea 6](2026-12-20-orbit-parte-anexo.md#tarea-6)

Referencia conservadora con CPU explícita para poder repetir en Linux. Registrar el backend usado y no mezclar resultados con Metal. Comprobar que la versión instalada no genera mensajes de diagnóstico propios, por ejemplo al cargar el binario. Si los produce, configurar el nivel de registro del motor y repetir, sin ignorar texto del usuario. Añadir un control negativo que detenga el hijo durante una petición y medir recuperación con un proceso nuevo. No redirigir la nota a un servicio HTTP.

- [x] Escribir `tests/engine.test.mjs` según el anexo.
- [x] Escribir `tests/fake.mjs` según el anexo.
- [x] Ejecutar `node --test tests/engine.test.mjs`. **Fallo esperado.** Faltan motor y cliente. Verificar que una respuesta truncada idéntica a una válida no se acepte.
- [x] Cargar pesos locales y limitar cada generación en `src/engine.mjs`.
- [x] Recibir fragmentos por tubería y devolver índices y memoria en `scripts/worker.mjs`.
- [x] Controlar el tiempo máximo, la ocupación y el cierre del proceso en `src/child.mjs`.
- [x] Preparar el ensayo con el motor real en `scripts/smoke.mjs`.
- [x] Ejecutar `node --test tests/engine.test.mjs && node scripts/smoke.mjs`. **Resultado esperado.** El doble termina por tiempo y el motor real procesa el ejemplo sin descargar. Salida 1 si pide revisión y 2 si no infiere. Ninguna corrida simulada acredita al modelo.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/engine.test.mjs tests/fake.mjs src/engine.mjs scripts/worker.mjs src/child.mjs scripts/smoke.mjs
git diff --cached --check && git commit -m "feat: integra Qwen en un proceso de inferencia local con tiempo acotado"
```

### Tarea 7 · Servidor local y separación por instalación · 3 h

Adaptar los límites de origen de Garantía. Servir recursos propios, responder con datos temporales y habilitar reglas aun si el hijo no está listo. La petición elige método, nunca empresa, identidad o archivo.

[Pruebas y archivos de referencia de la tarea 7](2026-12-20-orbit-parte-anexo.md#tarea-7)

Probar el servicio desde otra pestaña después de reiniciar con otra empresa. El navegador conserva la instancia original hasta recargar. Durante el arranque o tras una avería se informa de la disponibilidad. No ocultar una avería bajo un resultado de reglas.

- [x] Escribir `tests/server.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/server.test.mjs`. **Fallo esperado.** Falta la API. Un servidor sin comprobación de instancia aceptaría la pestaña anterior.
- [x] Validar perfil, instancia, rutas y entrada en `src/http.mjs`.
- [x] Escuchar solo en el bucle local y cerrar recursos en `server.mjs`.
- [x] Ejecutar `node --test tests/server.test.mjs && npm test`. **Resultado esperado.** Norte y Sur funcionan sin pesos. Este no invoca al cargador. El servidor devuelve 403, 409, 400 o 413 en los casos descritos.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/server.test.mjs src/http.mjs server.mjs
git diff --cached --check && git commit -m "feat: ofrece una API local por instalación sin guardar notas"
```

### Tarea 8 · Demo web con revisión y citas seleccionables · 4 h

Una vista con nota, estado del modelo y dos resultados separados. La cita debe seleccionar el intervalo original sin reconstruirlo por búsqueda. La pantalla de 390 px conserva el mismo recorrido que la de escritorio.

[Pruebas y archivos de referencia de la tarea 8](2026-12-20-orbit-parte-anexo.md#tarea-8)

En el ensayo real ejecutar `npm start` y visitar `http://127.0.0.1:4324`. Usar `node server.mjs sur` y `node server.mjs este` solo después de detener el proceso anterior. Antes del cierre repetir a mano la demostración del diseño con el modelo real. Los recorridos simulados de Playwright nunca se puntúan como calidad de IA.

- [x] Escribir `tests/browser.mjs` según el anexo.
- [x] Ejecutar `npx playwright install chromium && npm run test:ui`. **Fallo esperado.** Sin interfaz, no se encuentra el botón de ejemplo. La falta de Chromium es un problema de entorno.
- [x] Definir la revisión y los tres controles de la nota en `public/index.html`.
- [x] Resolver la lectura en escritorio y pantalla estrecha en `public/style.css`.
- [x] Vincular citas y descartar respuestas antiguas en `public/app.mjs`.
- [x] Ejecutar `npm run test:ui && npm test`. **Resultado esperado.** Cuatro recorridos con el doble de prueba. El resaltado corresponde al fragmento, la edición no revive respuestas y la página no solicita recursos externos.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/browser.mjs public/index.html public/style.css public/app.mjs
git diff --cached --check && git commit -m "feat: compara dos borradores y muestra su evidencia en la nota"
```

### Tarea 9 · Evaluación emparejada, coste y consumo · 5 h

Puntuar por ID contra las tres citas anotadas, nunca por mera coincidencia entre vías. Separar dos vueltas iguales en composición. Alternar el orden de los métodos y no dar la respuesta de uno al otro.

[Pruebas y archivos de referencia de la tarea 9](2026-12-20-orbit-parte-anexo.md#tarea-9)

En un equipo preparado, ejecutar además `npm run bench`. El código 0 de este comando solo cubre calidad y tiempos. El cierre integral necesita la tarea 10. Conservar los resultados de reglas y modelo lado a lado y anotar fallos por ID. No reintentar solo los casos lentos. Si un rechazo previo evita invocar al modelo en alguna de las 25 notas, registrar ese falso bloqueo y no acreditar 50 inferencias. El informe detalla las omisiones por vuelta e ID en `skipped`. Como prueba adicional, sustituir en una copia desechable la llamada al modelo de un solo ID por `revision` y verificar que la evaluación queda incompleta, sin volver a ejecutar ese caso para rellenar el cupo.

- [x] Escribir `tests/grade.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/grade.test.mjs`. **Fallo esperado.** Falta la función de puntuación. Verificar que 21 aciertos en cualquier vuelta o tres tiempos por encima de ocho segundos impiden aprobar.
- [x] Puntuar citas, tiempos y diferencias por ID en `scripts/grade.mjs`.
- [x] Ejecutar las dos vueltas y escribir únicamente las métricas en `scripts/check.mjs`.
- [x] Ejecutar `node --test tests/grade.test.mjs && npm test && npm run check`. **Resultado esperado.** La referencia de reglas genera `runs/base.json` con sus métricas reales. No está obligada a cumplir la meta del modelo. El ensayo sintético prueba la frontera de 22 y el p95.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/grade.test.mjs scripts/grade.mjs scripts/check.mjs
git diff --cached --check && git commit -m "feat: mide dos vueltas y compara contra citas independientes"
```

### Tarea 10 · Acreditar funcionamiento sin red y evitar falsos positivos · 4 h

Medir la memoria residente máxima del hijo nativo y del proceso conductor por separado. Acreditar red en una sesión Linux compatible con aislamiento y observación. El proceso real de inferencia se mide desde su arranque y no usa HTTP. En macOS se conserva la demo con la misma evaluación, pero la prueba Linux no certifica automáticamente ese Mac.

[Pruebas y archivos de referencia de la tarea 10](2026-12-20-orbit-parte-anexo.md#tarea-10)

En Linux ya preparado, respaldar primero la medición sin traza. Después ejecutar `npm run verify:offline`. La prueba solo acepta salida 0, sonda afirmativa, ningún intento IP, 50 inferencias y prueba del navegador superada. Si faltan utilidades, permisos de espacio de nombres o el modelo, salida 2. No elevar privilegios, desactivar protecciones del equipo ni interpretar una traza vacía como evidencia. Conservar resúmenes, nunca las trazas crudas. Antes de ejecutar, copiar la medición ordinaria a `runs/real-sin-traza.json` para no sobreescribirla. Comparar revisiones y huellas y documentar el coste de instrumentación.

- [x] Escribir `tests/offline.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/offline.test.mjs`. **Fallo esperado.** Falta el clasificador de trazas. Una traza vacía o una sonda que no detecte el intento de control nunca debe puntuar como éxito.
- [x] Clasificar intentos IP y evidencia ausente en `scripts/trace.mjs`.
- [x] Aislar el proceso y lanzar el control positivo en `scripts/offline.sh`.
- [x] Ejecutar `node --test tests/offline.test.mjs && npm test && bash -n scripts/offline.sh`. **Resultado esperado.** El clasificador reconoce fallos completos e incompletos y el guion tiene sintaxis válida. El paso siguiente es obligatorio para acreditar red real.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/offline.test.mjs scripts/trace.mjs scripts/offline.sh
git diff --cached --check && git commit -m "test: exige evidencia del motor sin red y controla la instrumentación"
```

### Tarea 11 · Guías, automatización y decisión comercial · 2 h

Hacer reproducible la demo y separar lo probado en CI del rendimiento que solo puede acreditarse con pesos reales. El informe de aceptación se redacta únicamente con evidencia de la ejecución futura.

[Pruebas y archivos de referencia de la tarea 11](2026-12-20-orbit-parte-anexo.md#tarea-11)

Usar `npm test && npm run check && npm run test:ui` en el árbol con el motor. Después del commit de esta tarea repetir la secuencia de instalación mínima en un clon limpio, como indica el cierre, para no retirar el motor del equipo medido. En el repositorio principal conservar la instalación completa y repetir el cierre del plan. Verificar enlaces, procedencia, licencias, ausencia de credenciales y estado Git. No crear remoto ni desplegar.

- [x] Escribir `tests/release.test.mjs` según el anexo.
- [x] Ejecutar `node --test tests/release.test.mjs`. **Fallo esperado.** Faltan guías y flujo de CI.
- [x] Automatizar las pruebas sin pesos en `.github/workflows/check.yml`.
- [x] Documentar instalación, límites y decisiones en `README.md`.
- [x] Ofrecer el mismo recorrido en inglés en `README.en.md`.
- [x] Ejecutar `npm test && npm run check && npm run test:ui`. **Resultado esperado.** Pruebas, referencia y cuatro recorridos correctos. Comprobar la variante sin pesos en el cierre.
- [x] Revisar el cambio y guardarlo en un commit local.

```sh
git add tests/release.test.mjs .github/workflows/check.yml README.md README.en.md
git diff --cached --check && git commit -m "docs: prepara reproducción bilingüe y automatización sin pesos"
```

## Ensayo de aceptación y decisión de entrega

### A. Probar que un error bloquea la entrega

- [x] Desde una revisión limpia de la futura implementación, ejecutar el siguiente ensayo en un clon desechable. La primera alteración cambia una cita en el proyector común. Deben fallar las aserciones de procedencia aun si los dos métodos producen la misma cadena. La segunda altera la integridad de la muestra, sin tocar la clave. Se espera salida 2 y ausencia del informe anterior.
- [x] Revisar que las pruebas vuelvan a verde al restaurar solo esos archivos dentro del clon. Documentar el resultado y retirar únicamente la copia temporal creada para este ensayo.

```sh
set -e
probe=$(mktemp -d)
git clone --local --quiet . "$probe/orbit-parte"
(
  cd "$probe/orbit-parte"
  npm ci --omit=optional
  npm test
  npm run check
  npx playwright install chromium
  npm run test:ui
  node --input-type=module <<'JS'
import {readFileSync,writeFileSync} from 'node:fs'
const path='src/parts.mjs'
const original=readFileSync(path,'utf8')
const changed=original.replace(/return\s*\{\s*state:\s*['"]borrador['"],\s*fields\s*,?\s*\}/,
  "fields.equipo = {...fields.equipo, text:'CITA_INVENTADA'}; return {state:'borrador',fields}")
if(original===changed)throw Error('No se insertó la regresión en la copia')
writeFileSync(path,changed)
JS
  result=0
  node --test tests/parts.test.mjs || result=$?
  test "$result" -eq 1
  git restore --worktree -- src/parts.mjs
  printf '\n' >> eval/notes.json
  result=0
  npm run check || result=$?
  test "$result" -eq 2
  test ! -e runs/base.json
  git restore --worktree -- eval/notes.json
  npm test
  npm run check
  git diff --exit-code
)
```

### B. Ejecutar el modelo y medir

- [x] En la instalación completa, verificar `git status --short` limpio, `git rev-parse HEAD`, `node -v`, `npm ls --depth=0` y `shasum -a 256 -c eval/manifest.sha256`. Identificar equipo, RAM física, sistema operativo, versión del binario y backend real. La máquina vista en planificación es un Apple M1 Max con 64 GiB. Es un dato de contexto y no una medición del piloto.
- [x] Preparar `npm ci --include=optional`, `npm run model` y `npx playwright install chromium` con conexión. Apagar el proceso anterior. Con los archivos ya presentes, probar `node scripts/smoke.mjs` y verificar que hay motor real. En un ensayo separado sin pesos, verificar reglas disponibles y modelo marcado como ausente. No borrar una caché válida para simularlo.
- [x] En una instalación nueva sin otra carga relevante, ejecutar `npm run bench` y conservar `runs/real.json` junto a los datos de entorno. Las dos vueltas recorren los mismos 25 IDs una vez cada una. No puntuar el calentamiento ni los casos de duda en ese denominador. Exigir 50 inferencias efectivas y 50 evaluaciones de reglas, sin respuestas memorizadas ni historial reutilizado.
- [x] Registrar el arranque desde el lanzamiento del hijo hasta estar listo, el primer resultado de calentamiento y la suma de ambos. El «frío» aquí significa proceso nuevo con pesos instalados. No implica vaciado de la caché del sistema operativo. Mantener estas tres medidas fuera del p95.
- [x] Guardar p50 y p95 en milisegundos por método. Usar las posiciones 25 y 48 contando desde 1 de las 50 muestras ordenadas. Un tiempo agotado no se elimina. Invalida la medición completa. Reportar la memoria residente máxima del conductor y del hijo en KiB por separado, sin sumarlos como si los picos fueran simultáneos. No inferir memoria GPU ni rendimiento en teléfonos.
- [x] Sin conexión externa, repetir el guion con la interfaz en escritorio y comprobar manualmente el diseño estrecho. Probar nota con dos equipos, cambio de perfil con pestaña anterior, edición durante la carga, detención del hijo y recuperación tras reiniciar. Revisar que no se conserven entradas en historial propio ni en almacenamiento web.
- [x] Con un marcador ficticio específico en una nota de desarrollo, inspeccionar stdout, stderr, archivos de `runs/` y almacenamiento de la página. La propia nota y sus citas pueden mostrarse en la sesión activa. Nada de eso debe persistir en los informes. Si aparece el marcador, detener la aceptación y documentar el canal sin copiar la nota.

### C. Demostrar el aislamiento

La UI usa el bucle local para comunicarse con el servidor. Las tuberías del hijo no requieren un puerto ni una llamada a otro servicio. Separar ambas mediciones.

- [ ] **Alternativa Linux.** En Linux compatible, con binarios, pesos y Chromium ya preparados en ese mismo sistema, ejecutar primero la medición ordinaria. Guardarla con `cp runs/real.json runs/real-sin-traza.json`. Ejecutar `npm run verify:offline`. El guion lanza una sonda independiente hacia el propio bucle local dentro de una red aislada. Debe observarse el intento, sin que haga falta un servidor de destino.
- [ ] **Alternativa Linux.** Confirmar que la ejecución posterior cubre al proceso nativo y sus descendientes, desde carga hasta cierre, sin intentos de conexión o envío IP. Inspeccionar `runs/offline.json`, salida del guion, versión de sistema y huellas. No aceptar un archivo de una sesión anterior. La prueba del navegador usa un doble para examinar recursos web. Repetir el recorrido con pesos reales, red externa desconectada y panel de red abierto. Registrar los destinos permitidos de bucle local sin guardar el cuerpo de ninguna nota.
- [x] Para el Mac u otro equipo sin este instrumental, registrar por separado la prueba funcional desconectada y la falta de acreditación de conexiones del motor. La aceptación estricta de ese equipo requiere observación equivalente con control positivo y cobertura de procesos nativos. No sustituirla por ausencia de errores, mediciones en otra máquina o una interceptación de JavaScript. Una traza fallida, incompleta o no disponible deja el requisito pendiente.
- [x] No combinar métricas entre máquinas. La comparación que avale un equipo debe tener la misma revisión del proyecto, sellos de datos y pesos, backend y equipo para reglas, modelo y evidencia de red. Publicar por separado los tiempos ordinarios y los de la traza.

### D. Puertas de aceptación

| Pregunta | Cumplimiento | Si falla |
| --- | --- | --- |
| ¿Son correctos los partes? | Al menos 22 de 25 completos en **cada** vuelta real. Campo y posición exactos | No promover el modelo. Separar errores de clasificación y solicitudes innecesarias de revisión |
| ¿Se abstiene cuando corresponde? | Cero borradores completos indebidos en las 10 dudas por vía, cero evidencia inventada y entradas inválidas rechazadas antes de inferir | Detener la demo de ese método y corregir |
| ¿Está completo el ensayo? | 50 inferencias reales, 50 recorridos de reglas, 2 × 25 IDs únicos por método y 10 controles aparte | Marcar evidencia insuficiente, sin rellenar resultados |
| ¿Responde a tiempo? | p95 del modelo ≤ 8.000 ms tras precarga, con memoria y arranque documentados | Conservar la referencia de reglas para ese equipo |
| ¿Se puede afirmar que opera sin red? | Motor observado dentro de aislamiento con sonda positiva, sin conexiones salientes, UI solo local y cero filtraciones | Si hubo fuga, detener. Si faltan instrumentos, señalar evidencia incompleta |
| ¿Conviene usar IA? | Mejora en partes correctos frente a reglas en ambas vueltas y todas las condiciones anteriores cumplidas | Si empatan, gana la plantilla o el resultado varía entre vueltas, recomendar el método más sencillo y ampliar después la muestra |

El resultado por comando tiene un ámbito concreto. `npm run check` valida los controles de la referencia y registra su precisión. `npm run bench` evalúa el modelo real, exactitud, volumen, memoria y latencia. `npm run verify:offline` añade aislamiento y verificación automatizada. La decisión de producto requiere además revisar los resultados y las condiciones de la tabla. **0** indica cumplimiento del alcance ejecutado, **1** una regresión, fuga o umbral incumplido, **2** evidencia incompleta o imposibilidad de medir. Los comandos estándar de Node y Playwright conservan sus propios códigos de salida.

### E. Evidencia, revisión y cierre local

- [x] Redactar `docs/aceptacion.md` solo al contar con datos observados. Incluir fecha, revisión, equipo, RAM, sistema, versiones, modelo, licencia y huellas. Identificar qué fue real, qué se simuló y qué sigue pendiente. Anotar para cada vuelta aciertos, fallos por ID, falsos bloqueos, casos en que solo gana un método, cambios de respuesta y resultados de controles difíciles.
- [x] Incluir tiempos, consumo, cobertura de red y decisión por equipo. El coste de API externa de una corrida totalmente local será USD 0. Dividir el coste por aciertos solo cuando haya alguno. Indicar «sin calcular» si son cero. Excluir electricidad, equipo, trabajo humano y coste de instalación inicial.
- [x] Si la IA supera los criterios, proponer un ensayo de campo con dos empresas que hayan pedido procesamiento local y presten equipos. Alternar el orden de uso de formulario e IA, medir tiempo hasta un parte correcto con correcciones y registrar desacuerdos del técnico. No extrapolar demanda desde 25 notas sintéticas.
- [x] Revisar `git status --short --ignored`, `git ls-files`, `git diff --check` y las licencias. Mantener los pesos, carpetas temporales, trazas, notas privadas y datos de empresas fuera de Git. Confirmar que no se modificaron instalaciones vecinas. Antes de una eventual publicación, preparar un recorrido local de 90 segundos con datos ficticios y revisar la captura.
- [x] Guardar el acta mediante `git add docs/aceptacion.md && git diff --cached --check && git commit -m "docs: registra evidencia local de Orbit Parte"`. Repetir `npm test`, `npm run test:ui` y `npm run check`. Si se modifica el motor, los controles o las fuentes, volver a medir la revisión correspondiente. No publicar ni afirmar protección remota de ramas en esta fase.

## Referencias técnicas de preparación

El [archivo del editor](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9) y sus [metadatos](https://huggingface.co/api/models/Qwen/Qwen2.5-1.5B-Instruct-GGUF?blobs=true) identifican el candidato de 1.117.320.736 bytes. El anexo fija su revisión y SHA-256. La [guía de instalación](https://node-llama-cpp.withcat.ai/guide/) y las [opciones del motor](https://node-llama-cpp.withcat.ai/api/type-aliases/LlamaOptions) guían la preparación sin compilación o descarga en uso normal. Verificar en la versión instalada el contrato de [sesiones](https://node-llama-cpp.withcat.ai/api/classes/LlamaChatSession) y [gramáticas](https://node-llama-cpp.withcat.ai/guide/grammar).

Para instrumentar la prueba, revisar [consumo de recursos de Node](https://nodejs.org/docs/latest-v22.x/api/process.html#processresourceusage), [strace](https://man7.org/linux/man-pages/man1/strace.1.html) y [unshare](https://man7.org/linux/man-pages/man1/unshare.1.html). Estas referencias documentan mecanismos. No constituyen evidencia de los resultados del piloto.

Cuando se autorice el desarrollo, se podrá trabajar con `executing-plans` en el repositorio o con `subagent-driven-development` para separar implementación y revisión. El conjunto reservado debe mantenerse apartado del ajuste de los métodos en ambas modalidades.

# Orbit Parte · Diseño del piloto 08

20 de diciembre de 2026 · Servicio técnico de climatización en República Dominicana

## Una decisión al terminar la visita

Un técnico que trabaja sin cobertura quiere pasar de apuntes breves a un parte que pueda revisar antes de salir del establecimiento. Pega una nota en español. **Orbit Parte** identifica **equipo**, **incidencia** y **trabajo pendiente**. Para cada campo permite localizar el fragmento que lo respalda. El resultado es un borrador temporal. El técnico corrige la nota y lo vuelve a preparar cuando hace falta.

Es el piloto 08 «Parte técnico local» de la hoja de ruta, idea 55. Se dirige a empresas con conectividad intermitente o restricciones para enviar notas externas. La pregunta comercial es si la inferencia en el equipo del técnico mejora una plantilla de reglas lo suficiente para justificar preparar y mantener el modelo. Presupuesto orientativo de 34–46 horas.

## Recorrido de 90 segundos

| Tiempo | Acción | Evidencia esperada |
| --- | --- | --- |
| 0–15 s | Abrir Norte con el equipo ya preparado y sin Internet. Pegar «Queda revisar desagüe. Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro.» | Se ve la nota, la empresa y si el modelo está disponible |
| 15–40 s | Preparar el parte y comparar los dos métodos | La respuesta de referencia es «Split de 12,000 BTU», «Gotea por el frente» y «Queda revisar desagüe». Resaltar la fuente al elegir cada campo. El lavado ya ejecutado no es trabajo pendiente |
| 40–60 s | Quitar «Queda revisar desagüe.» | La edición retira el resultado anterior. Indicar revisión por falta de pendiente. No inventar una acción |
| 60–75 s | Probar «Split de 12,000 BTU y consola de 18,000 BTU. Una gotea. Falta revisar drenaje.» | Advertir que se separe la visita por equipo. No adjudicar la avería a uno por aproximación |
| 75–90 s | Recuperar la nota de una sola unidad, revisar y limpiar | Volver a preparar. Al limpiar, desaparecen nota y resultado. No hay envío, alta ni modificación de órdenes |

Los ejemplos de demostración expresan expectativas. Mostrar los resultados reales por separado, incluidos los desacuerdos. No programar respuestas por ejemplo. Ante una entrada vacía, excesiva o con controles prohibidos, rechazarla antes de inferir. Las pruebas también incluirán instrucciones incrustadas, negaciones y cambios de nota durante el cálculo.

## Límites y activación de Orbit

Repositorio independiente `orbit-parte`, módulo `parte` y perfil `{schema:1,company,modules}`. Se conserva la [convención de la suite](https://github.com/Deividc47/orbit-garantia/blob/main/docs/transicion-orbit.md). El perfil se valida al arrancar, antes de abrir pesos o recibir notas. Se rechazan empresas, versiones y módulos desconocidos, duplicados y claves extra. La lista de módulos se amplía únicamente aquí.

| Perfil ficticio | Selección | Comportamiento |
| --- | --- | --- |
| Norte | `parte` | Opera de forma independiente |
| Sur | `repuesto`, `garantia`, `seguimiento`, `orden`, `parte` | La demo solo prepara partes de Sur. No transfiere texto ni abre otros productos |
| Este | `pliego` | Interfaz y API devuelven 404 sin preparar el motor |

Una instalación por proceso en `127.0.0.1:4324`. No se acepta empresa ni ruta de pesos del navegador. Un identificador nuevo tras reiniciar invalida pestañas anteriores. Los perfiles son una simulación local de la selección comercial, sin autenticación de producción.

Quedan fuera el audio, fotos, diagnóstico, sugerencias de reparación, generación de prosa, historial, sincronización, exportación automática, aplicación móvil y escritura en Alcance AI u Orbit Orden. El piloto usa notas ficticias. La demo no guarda el contenido en disco, almacenamiento del navegador, métricas ni registros de aplicación. No promete borrado forense del equipo.

## Contrato de extracción verificable

1. Aceptar una única nota de hasta 1.200 unidades UTF-16. Conservar el original y los límites de cada fragmento. Separar por puntuación y saltos de línea sin romper cantidades como «12,000». Delimitar hasta 24 fragmentos no vacíos. Una nota que no se pueda separar con garantías pasa a revisión.
2. La plantilla de reglas usa expresiones en español para equipos, problemas y trabajo por hacer. El modelo compacto recibe los mismos fragmentos numerados. El texto de la nota se trata como dato. Ninguno puede invocar herramientas. Las reglas no preparan una respuesta para el modelo.
3. Cada vía devuelve tres índices o valores nulos, uno por campo, en un objeto cerrado. No se permite que el modelo redacte el valor final. El servidor comprueba límites, tipo, claves y asignación única. Reconstruye cada valor con `nota.slice(inicio, fin)`. La interfaz muestra la selección y destaca su ubicación exacta en la nota, incluso si una frase aparece dos veces.
4. Un índice inexistente o repetido, una salida truncada, un campo ausente, una contradicción, dos equipos detectados o una tarea ya terminada tratada como pendiente impiden presentar el parte como completo. Distinguir `borrador`, `revision` y `no_disponible`. El texto literal demuestra procedencia. La corrección semántica se comprueba por separado con una clave anotada por separado durante la evaluación.
5. Editar o limpiar descarta resultados y cancela la solicitud visible. Ignorar respuestas tardías. Un fallo del motor conserva el acceso explícito a las reglas. Un resultado de reglas nunca cuenta como éxito de IA. Si discrepan, mostrar ambos y pedir revisión. Incluso si coinciden, el técnico conserva la decisión final.

## Modelo y funcionamiento sin red

Se propone [Qwen2.5-1.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9) Q4_K_M, identificado por el editor con licencia Apache-2.0. La [ficha de archivos](https://huggingface.co/api/models/Qwen/Qwen2.5-1.5B-Instruct-GGUF?blobs=true) permite fijar la descarga de `qwen2.5-1.5b-instruct-q4_k_m.gguf` a 1.117.320.736 bytes y SHA-256 `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`. Es un candidato por evaluar. No se descargó durante el diseño.

- **Preparación con conexión.** Instalar y fijar dependencias y binarios. Descargar los pesos una vez mediante una orden explícita, verificar revisión, tamaño y huella antes de moverlos a la caché ignorada por Git. Verificar una inferencia de calentamiento sin notas de usuarios.
- **Uso normal.** Proceso local de Node.js con [node-llama-cpp](https://node-llama-cpp.withcat.ai/guide/) 3.22.4 como candidato, cargado desde la instalación y el archivo local. Un proceso hijo de inferencia sin servidor propio mantiene los pesos disponibles. Nuevo contexto de conversación por nota, temperatura cero, [salida restringida](https://node-llama-cpp.withcat.ai/guide/grammar) y tiempo máximo. Una sola generación a la vez. Sin Ollama, claves, descargas automáticas ni recursos web de terceros.
- **Fallo recuperable.** Si faltan pesos o binarios, la huella es incorrecta o el motor excede el límite, informar del problema sin copiar el texto en el error. La preparación es una acción explícita. No reintentar con servicios externos.
- **Prueba de red.** Separar el acceso del navegador a la interfaz local de la inferencia, que usa solo comunicación entre procesos. Ensayar el motor precargado sin salida de red y observar procesos descendientes con evidencia del sistema operativo. Verificar que el instrumento detecta un intento de prueba separado y que no hay solicitudes externas del navegador. Si no hay observación suficiente, informar «sin verificar» y no aprobar la afirmación de cero conexiones. Un bloqueo de `fetch` por sí solo no cubre el motor nativo.

## Qué se aprovecha de los proyectos anteriores

| Referencia local revisada | Adaptación |
| --- | --- |
| Alcance AI · `5b0a344` · `public/visits.mjs` | Vocabulario de visita y límite de notas. No equiparar borrador y visita registrada |
| Alcance Voz · `f3ede9d` · `public/review.mjs` | Revisión del texto antes de aceptar una interpretación y retirada de resultados dudosos |
| Orbit API · `cc59301` · `src/assistant.mjs` | Salida estructurada restringida y validación independiente de lo que dice el modelo |
| Orbit Eval · `fbc97eb` · `src/compare.mjs` | Cotejo por ID, diferencias emparejadas y gravedad de errores |
| Orbit Pliego · `474d111` · `public/app.mjs` | Fuente visible, cancelación y descarte de respuestas atrasadas |
| Orbit Repuesto · `5bdba14` y Orbit Garantía · `d6f9af6` · `src/model.mjs`, `scripts/model.mjs` y `server.mjs` | Preparación explícita, caché verificada, recursos locales y protección de origen. El codificador E5 de esos módulos no genera los tres índices |
| Orbit Seguimiento · `da1460b` · `src/local.mjs` y `src/gate.mjs` | Contrato estricto, salida acotada, separación de reglas y modelo, códigos de control. Sustituir el cliente HTTP por inferencia integrada |
| Orbit Orden · `f02f900` · `src/profile.mjs`, `scripts/check.mjs` y `scripts/measure.mjs` | Activación v1, evaluación aislada, diagnósticos sin contenido privado y comprobación de resultados contra una clave separada |

Son adaptaciones locales. Ningún módulo anterior deberá instalarse, cambiar sus archivos ni estar ejecutándose para probar Orbit Parte.

## Cuándo aceptar el piloto

| Control | Condición para declarar éxito |
| --- | --- |
| Calidad | Reservar antes de ajustar reglas o instrucciones 25 notas inéditas completas con una clave de fragmentos revisada por separado. Exigir al modelo al menos 22/25 partes íntegramente correctos. Un campo incorrecto invalida la nota. No sustituir omisiones por éxitos |
| Dudas y privacidad | Lote aparte de casos incompletos, ambiguos, negados y malformados. Exigir cero borradores completos indebidos en ese lote, cero citas inventadas, cero notas persistidas y cero fugas. Las negativas justificadas no inflan el 22/25 |
| Latencia | Precargar, calentar con un ejemplo distinto y ejecutar dos vueltas de las 25 notas sin reutilizar respuestas por método. Registrar las 50 mediciones, p50 y p95 por vía. La posición 48 ordenada del modelo debe ser como máximo 8.000 ms. Separar arranque en frío, carga y primer resultado |
| Repetibilidad | Puntuar las mismas 25 notas una vez por vuelta. Exigir el umbral en ambas y declarar variaciones por ID. Publicar aciertos, falsos bloqueos, diferencias con reglas, memoria máxima, equipo, RAM, sistema, motor, modelo, revisión, backend y coste de API externa por acierto |
| Sin conexión | Cero conexiones de red del motor y cero salidas externas de la interfaz durante la prueba. Incluir el resultado del control del instrumento. Si falta el modelo real, el equipo o la evidencia, la evaluación completa queda pendiente |
| Automatización | Pruebas del contrato, permisos, interfaz de escritorio y móvil, regresión deliberada y CI sin pesos. Evaluación real local separada. Salidas 0 al cumplir, 1 por regresión o fuga y 2 por evidencia incompleta. Etiquetar resultados simulados y reales por separado |

Si la plantilla empata o supera al modelo, recomendar el formulario con reglas para ese equipo. Si el modelo mejora la extracción y cumple las salvaguardas, proponer medir con técnicos el tiempo hasta un parte correcto. Los resultados de la máquina de desarrollo no autorizan conclusiones sobre otros equipos.

## Entrega de esta fase

Diseño y plan de ejecución en el repositorio local. La implementación futura incluirá demo, preparación del modelo, evaluación, guías ES/EN, acta y flujo de pruebas. La instalación, la descarga de pesos y la publicación quedan fuera de esta fase.

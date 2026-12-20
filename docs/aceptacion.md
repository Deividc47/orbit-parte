# Orbit Parte · Acta de aceptación local

20 de diciembre de 2026 · Piloto 08 · Revisión ejecutable `64cb211a2dfb65847ce3f14fc436d0ee913a6342`

**Apto para demostrar en este Mac con notas ficticias y revisión humana.** El modelo situó correctamente los tres campos en 25 de 25 notas en cada vuelta. La plantilla resolvió dos y pidió revisión en 23. La diferencia mide cobertura frente a estas reglas concretas. El siguiente paso comercial es comprobar si el técnico termina antes y con menos correcciones.

[Ver escritorio](img/parte.png) · [Ver móvil](img/parte-movil.png) · [Diseño](superpowers/specs/2026-12-20-orbit-parte-design.md) · [Plan](superpowers/plans/2026-12-20-orbit-parte.md)

## Cómo se obtuvo la muestra

El primer lote se selló en `4c0d887`. Al pedir a Qwen que eligiera frases mediante una gramática JSON, acertó 11/25 en ambas vueltas, frente a 4/25 de las reglas. El control de calidad devolvió 1. Ese lote pasó a desarrollo. Se revisaron errores, se amplió el vocabulario de reglas y se cambió el método del modelo. La medición inicial es reproducible en `1288986`.

Para la decisión se creó **otra reserva de 25 notas**, con la misma distribución prevista y sin reutilizar las primeras. Una sesión independiente redactó los casos y una segunda revisó los 75 intervalos. Se selló en `85e45bc` antes de ejecutar la evaluación final. No se ajustó el clasificador con sus resultados. La primera muestra y la segunda son distintas, por lo que restar sus porcentajes no estima el efecto del cambio.

Cada vuelta usa los mismos 25 IDs del segundo lote. La siguiente invierte el orden de las notas y los métodos. Se compara texto, inicio y fin UTF-16 de equipo, incidencia y pendiente. Un error de posición invalida el parte completo. Las diez dudas y el calentamiento quedan fuera del denominador. Hay 25 casos distintos, aunque se cronometren 50 ejecuciones por vía.

## Resultados

| Método | Vuelta 1 | Vuelta 2 | Revisiones innecesarias por vuelta | Borradores indebidos en dudas | Citas inventadas |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reglas | 2/25 | 2/25 | 23 | 0/10 | 0 |
| Qwen local | 25/25 | 25/25 | 0 | 0/10 | 0 |

En ambas vueltas las dos vías acertaron P01 y P16. Solo Qwen acertó P02–P15 y P17–P25. Esos 23 casos fueron abstenciones de las reglas. Ningún ID favoreció solo a las reglas ni varió entre vueltas. La repetición aislada obtuvo los mismos resultados. Ante discrepancias la interfaz pide revisar, incluso si el modelo acertó. Por ello **25/25 del clasificador no supone 25 partes aprobados automáticamente**.

La vía de IA usa Qwen para puntuar cuatro etiquetas por fragmento. La cuarta corresponde a contexto o trabajo realizado. El [selector](../src/engine.mjs) busca la mejor asignación de tres índices distintos según la suma de logaritmos de las razones de probabilidad frente a la cuarta etiqueta. Excluye señales por debajo de 0,03, frases con más de 0,90 para la cuarta etiqueta y tareas detectadas como terminadas. Una diferencia de hasta 0,1 entre las mejores asignaciones conduce a revisión. Son parámetros de desarrollo, sin calibración con datos de campo. Se usa temperatura cero, contexto nuevo por nota y solo se conserva el prefijo fijo entre fragmentos de una misma nota.

La plantilla no propone candidatos al modelo. Ambos usan el mismo segmentador y validaciones. El trabajador devuelve índices o una abstención por tubería. El navegador recibe fragmentos reconstruidos de la nota original. Las diez dudas también prueban estas defensas comunes. Algunas se resuelven antes de inferir.

## Tiempos y recursos

| Ejecución | Reglas p50 / p95 | Qwen p50 / p95 | Carga | Primer resultado | Total en frío |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinaria | 0,053 / 0,177 ms | 709,55 / 767,90 ms | 1.621,40 ms | 728,29 ms | 2.349,69 ms |
| Red bloqueada | 0,051 / 0,106 ms | 706,83 / 848,83 ms | 1.518,29 ms | 716,23 ms | 2.234,53 ms |

| Ejecución | RSS máximo evaluador | RSS máximo motor | Inferencias efectivas | Pasadas de reglas |
| --- | ---: | ---: | ---: | ---: |
| Ordinaria | 49.296 KiB | 1.786.464 KiB | 50/50 | 50/50 |
| Red bloqueada | 49.216 KiB | 1.770.704 KiB | 50/50 | 50/50 |

Los percentiles corresponden a las posiciones 25 y 48 de 50 tiempos ordenados. Se recalcularon desde las muestras y se verificaron contra ambos informes. No hubo omisiones ni tiempos agotados. Cada inferencia es una solicitud completa de clasificación de una nota. El tiempo en frío parte de un proceso nuevo con pesos instalados, sin vaciar la caché del sistema. Los picos de procesos se miden por separado. No representan memoria exclusiva de GPU. El coste de API externa fue USD 0 en total y por acierto para cada vía. Se excluyen instalación, equipo, electricidad y tiempo humano.

## Entorno reproducible

- Apple M1 Max, 64 GiB, macOS 27.2.1, Darwin 27.2.0 arm64. Node.js 22.23.4 y npm 10.9.9. Playwright 1.58.2 y Chromium.
- `node-llama-cpp` 3.22.4, MIT. El binario disponible en Apple Silicon utiliza Metal con 29 capas en GPU. Se midió este backend en lugar del binario exclusivo de CPU previsto inicialmente. Playwright usa Apache-2.0.
- [Qwen2.5-1.5B-Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9), Q4_K_M, Apache-2.0 según el editor. Revisión `91cad51170dc346986eccefdc2dd33a9da36ead9`, archivo de 1.117.320.736 bytes. SHA-256 `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`.
- SHA-256 de [notas](../eval/notes.json) `34f43df7a3bbde565fdff1aab740c3581592463d1202b930b92c06af42538a24` y [clave](../eval/key.json) `86dcf0d2aca4922acd9c78c85af6b63b004e6baa130da496d9a4e806bbeced46`. Verificar con `shasum -a 256 -c eval/manifest.sha256`.
- Informes locales ignorados por Git en `runs/real-sin-traza.json`, `runs/real.json` y `runs/offline.json`. Los tiempos de referencia proceden del primero. El segundo registra la repetición. El tercero acredita el aislamiento. Las tres revisiones y huellas coinciden.

## Aislamiento y privacidad

En macOS el [verificador](../scripts/offline-mac.mjs) impuso `(deny network* (with send-signal SIGKILL))` al evaluador, al trabajador nativo y a sus descendientes. El proceso inocuo terminó en 0. Los controles TCP, UDP y TCP desde un hijo contra el bucle local terminaron con SIGKILL. La evaluación completa terminó en 0 con la red denegada. Se acredita funcionamiento con cero conexiones permitidas al motor durante ese ensayo. Esta política no genera una traza de cada llamada al sistema. La ruta Linux de `unshare` y `strace` tiene pruebas de clasificación sintéticas y queda sin ejecutar sobre Linux.

El [recorrido con pesos](../tests/live.mjs) se repitió con la siguiente restricción de salidas IP. Chromium solo solicitó `/`, `/style.css`, `/app.mjs`, `/api/config` y `/api/parte` al mismo origen en 127.0.0.1. Se registraron cero solicitudes externas de la página.

```sh
/usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip "*:*"))(allow network-outbound (remote ip "localhost:*"))' node tests/live.mjs
```

Se comprobaron seis selecciones literales en 1360 y 390 px. También se probaron la nota incompleta, dos equipos, la caída del hijo, continuidad de reglas, cambio de Norte a Sur en el mismo puerto, rechazo de la pestaña anterior y recuperación tras recargar. No se detectó el marcador sintético en las salidas observadas, URL, consola ni informes. El almacenamiento local y de sesión, cookies, IndexedDB y cachés web estaban vacíos. No se afirma borrado forense ni protección frente a otros programas del equipo.

## Controles de entrega

- Pasaron 25 pruebas de Node, el control de referencia y cuatro recorridos de Chromium con doble en Norte y Sur. El perfil Este responde 404. Las pruebas de interfaz cubren edición en vuelo, limpieza, discrepancias, límites y reinicios.
- En un clon temporal de `64cb211` con `npm ci --omit=optional`, las reglas produjeron un borrador y el modelo indicó indisponibilidad. Una cita inventada provocó salida 1. Un byte adicional en la muestra provocó salida 2 y retiró el informe anterior. Al restaurar los archivos volvieron a pasar las pruebas y el control. Se retiró la copia.
- En esta fase local se verificaron los comandos de la [automatización sin pesos](../.github/workflows/check.yml). La publicación y la protección de rama corresponden a una fase posterior.

## Decisión para el siguiente piloto

Probar con dos empresas que soliciten procesamiento local y faciliten sus equipos. Alternar formulario y asistencia de IA en visitas comparables. Medir tiempo hasta un parte correcto, correcciones, revisiones innecesarias y desacuerdos del técnico. Mantener la decisión humana. La muestra sintética es pequeña, la cobertura de las reglas es baja y el resultado de este Mac no permite afirmar demanda, rendimiento móvil ni fiabilidad en visitas reales.

## Comprobación posterior en GitHub

El repositorio público [Deividc47/orbit-parte](https://github.com/Deividc47/orbit-parte) exige una solicitud de cambios actualizada con `main` y el control **Orbit Parte / Evidencia y revisión** de GitHub Actions. La regla incluye a los administradores. Se permiten cero aprobaciones externas. El envío forzado y el borrado de `main` están deshabilitados.

| Prueba | Evidencia observada |
| --- | --- |
| [Versión de referencia](https://github.com/Deividc47/orbit-parte/actions/runs/50697513434/job/156438622144) | El commit `b64bf16` superó las 25 pruebas, la evaluación de las reglas y cuatro recorridos de Chromium. |
| [Cambio aislado](https://github.com/Deividc47/orbit-parte/pull/1/files) | Se retiró la comprobación del trabajo ya completado en `src/parts.mjs`. Las pruebas y el flujo de CI quedaron intactos. |
| [Trabajo fallido](https://github.com/Deividc47/orbit-parte/actions/runs/50697574705/job/156438807508) | Fallaron tres pruebas. Para «Se cambió correa» se esperaba `revision` y se obtuvo `borrador`. El proceso devolvió 1. |
| [Solicitud #1](https://github.com/Deividc47/orbit-parte/pull/1) | La API devolvió `draft=false`, `mergeable=true` y `mergeable_state=blocked`. La rama se podía integrar sin conflictos. Se cerró sin fusionar y se eliminó la rama de prueba. |

GitHub Actions comprueba las reglas y el contrato sin descargar pesos. Para evaluar calidad, latencia y funcionamiento sin red se requieren los ensayos locales con el modelo real.

# Orbit Parte

[English](README.en.md) · [Resultados del piloto](docs/aceptacion.md) · [Vista móvil](docs/img/parte-movil.png)

**De apuntes de climatización a un parte de visita verificable.** Un técnico pega una nota en español, compara una plantilla de reglas con Qwen local y selecciona cada campo para ver de dónde salió. Puede hacerlo sin cobertura tras la preparación inicial.

![Orbit Parte muestra el trabajo pendiente resaltado en la nota y los dos borradores](docs/img/parte.png)

## Prueba de 90 segundos

Usa Node.js 22.23.4, npm 10.9.9 y Git. Para probar las reglas sin descargar el modelo ejecuta lo siguiente desde la raíz.

```sh
npm ci --omit=optional
npm start
```

Abre [Orbit Parte en este equipo](http://127.0.0.1:4324). El perfil predeterminado es Norte. Si el modelo figura como no disponible, puedes seguir con las reglas.

1. Elige **Visita completa** y **Preparar parte**. Selecciona **Trabajo pendiente**. La nota debe resaltar «Queda revisar desagüe». El lavado del filtro ya se hizo.
2. Elige **Sin pendiente** y vuelve a preparar. El técnico debe indicar qué falta antes de usar el borrador.
3. Prueba **Dos equipos**. Se solicita separar las notas para evitar atribuir una avería a la unidad equivocada.
4. Edita la nota durante el cálculo. El resultado anterior desaparece. **Limpiar** retira la nota y los campos.

## Comparar con IA local

Detén el servidor. Con conexión, instala el motor y descarga [Qwen2.5-1.5B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9) una vez. El archivo de 1,12 GB queda en `.models/`. La [verificación](src/weights.mjs) comprueba tamaño y SHA-256. El arranque normal utiliza el binario y los pesos instalados.

```sh
npm ci --include=optional
npm run model
node scripts/smoke.mjs
npm start
```

Espera a **Modelo listo**. El motor usa Metal en Apple Silicon y solicita CPU en los demás sistemas. Requiere un binario compatible de `node-llama-cpp`. Si se interrumpe el motor, comprueba la instalación, reinicia el servidor y recarga la página. El tiempo límite de cada solicitud al motor es de 30 segundos.

## Qué comprueba el piloto

- El [servidor](src/http.mjs) escucha en `127.0.0.1` y valida empresa, origen e instancia. Ejecuta `node server.mjs sur` para simular una empresa con varios módulos o `node server.mjs este` para comprobar el 404 del módulo inactivo. Usa un perfil por proceso. Al reiniciar, recarga las pestañas anteriores.
- El [segmentador](src/parts.mjs) conserva posiciones UTF-16 y cantidades como «12,000». Admite hasta 1.200 unidades UTF-16 y 24 fragmentos. Usa una frase por dato y un equipo por nota.
- Las [reglas](src/rules.mjs) buscan expresiones de servicio. En paralelo, un [proceso local](src/engine.mjs) puntúa cada frase como equipo, incidencia, pendiente u otro. Elige tres posiciones distintas o pide revisión. La API reconstruye las citas desde la nota. El modelo nunca redacta el parte.
- Una cita literal demuestra procedencia. Puede estar mal clasificada. Revisa ambos resultados, incluso si coinciden. La aplicación usa ejemplos ficticios y carece de autenticación de producción. No guarda historial, envía notas, diagnostica ni modifica órdenes.

## Resultado local

En el Apple M1 Max, Qwen acertó los tres campos de **25/25 notas** en ambas vueltas, con un p95 de **768 ms**. Las reglas resolvieron 2/25 y pidieron revisar las otras 23. Ambos métodos se abstuvieron en los diez controles. Son datos sintéticos de una sola muestra. La [evaluación](docs/aceptacion.md) detalla la primera iteración, los controles y los límites de esta comparación.

## Reproducir la evaluación

```sh
npm test
npm run check
npx playwright install chromium
npm run test:ui
```

El [flujo de CI](.github/workflows/check.yml) ejecuta el contrato, los controles de reglas y Chromium con un doble del modelo. Para la prueba real usa la instalación completa. Detén la demo antes de medir.

```sh
npm run test:live
npm run bench
cp runs/real.json runs/real-sin-traza.json
npm run verify:offline
```

La verificación repite la medición y reemplaza `runs/real.json`. En macOS usa `sandbox-exec` con controles locales. En Linux requiere `unshare`, espacios de nombres habilitados y `strace`. El tráfico del navegador se verifica por separado. Los informes de `runs/` quedan fuera de Git.

Los controles `check`, `bench` y `verify:offline` usan **0** para cumplimiento, **1** para regresión o umbral incumplido y **2** para evidencia incompleta. La evaluación exige 22 de 25 partes completos en ambas vueltas, p95 de hasta 8 s y cero borradores indebidos en diez controles. Consulta el [acta](docs/aceptacion.md) para interpretar los resultados en el equipo medido.

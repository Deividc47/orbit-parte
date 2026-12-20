# Orbit Parte

[English](README.en.md)

Pega una nota ficticia de una visita de climatización. Comprueba el equipo, la incidencia y el trabajo pendiente seleccionando el fragmento original. El parte es temporal. Ningún método autoriza una reparación ni modifica órdenes.

Con Node 22.23.4 y Git, ejecuta `npm ci --omit=optional` para probar reglas y `npm start` para abrir el servicio en http://127.0.0.1:4324. Para comparar con el modelo, detén el proceso y prepara con Internet `npm ci --include=optional`, `npm run model` y `node scripts/smoke.mjs`. Vuelve a iniciar con `npm start` y comprueba que el modelo esté listo. La descarga de Qwen2.5-1.5B-Instruct Q4_K_M ocupa unos 1,12 GB.

Ejecuta `npm test` y `npm run check`. Instala Chromium con `npx playwright install chromium` y ejecuta `npm run test:ui`. La calidad real requiere `npm run bench` y la comprobación aislada en Linux requiere `npm run verify:offline`. Guarda las mediciones sin traza aparte. Los controles de CI usan reglas y dobles. No certifican inferencia ni red.

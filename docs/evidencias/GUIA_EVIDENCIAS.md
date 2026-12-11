# Guía de Evidencias Visuales (`docs/evidencias/`)

Coloque en esta carpeta las capturas de pantalla verificadas en producción antes de la entrega final:

1. `01_despliegue_componentes.png`: Panel de Render con los 3 microservicios activos + panel de Vercel con `frontend-react` y respuestas JSON `GET /`.
2. `02_login_google_oauth.png`: Pantalla de consentimiento de Google OAuth 2.0 e ingreso al perfil en React.
3. `03_crud_clientes_servicios.png`: Creación y listado de clientes (con coordenadas geocodificadas) y servicios contratados.
4. `04_consumo_clima_open_meteo.png`: Registro de consumo mostrando la tarjeta con temperatura (°C) y precipitación (mm) devueltas por Open-Meteo.
5. `05_facturacion_y_pqrs.png`: Generación/pago de factura calculada en servidor y respuesta formal de una PQRS.
6. `06_reportes_pdf_ia_gemini.png`: PDFs generados mostrando el recuadro **"Sugerido por IA – requiere revisión humana"** redactado por Google Gemini.
7. `07_resiliencia_fallas_controladas.png`: Evidencias de resiliencia (consumo creado con clima `null` ante URL inválida de Open-Meteo, PDF con texto de respaldo ante llave IA inválida, y JSON `502` cuando `srv-servicios` no responde).

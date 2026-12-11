-- =============================================================================
-- 03_datos_ejemplo.sql
-- Datos ficticios iniciales: tarifas, 5 clientes en ciudades distintas,
-- servicios contratados, 6 meses de consumos con clima, facturas y PQRS.
-- =============================================================================

BEGIN;

-- 1. Tarifas configurables por tipo de servicio (COP)
INSERT INTO servicios_publicos.tarifa (tipo, valor_unidad, cargo_fijo) VALUES
  ('Acueducto', 3450.00, 14200.00),
  ('Energía',    860.00,  9800.00),
  ('Gas',       2350.00,  6500.00)
ON CONFLICT (tipo) DO UPDATE
  SET valor_unidad = EXCLUDED.valor_unidad,
      cargo_fijo   = EXCLUDED.cargo_fijo;

-- 2. Clientes ficticios en 5 ciudades de Colombia
INSERT INTO servicios_publicos.cliente (documento, nombre, direccion, ciudad, latitud, longitud, telefono, estado, creado_por) VALUES
  ('1017245890', 'Camila Restrepo Mejía',    'Cra. 43A # 14-57 Apto 602',     'Medellín',     6.244203, -75.581212, '3004128890', 1, 1),
  ('1020784312', 'Andrés Felipe Castellanos','Calle 72 # 10-34 Of. 405',      'Bogotá',       4.710989, -74.072092, '3107854321', 1, 1),
  ('1144098234', 'Valentina Orozco Caicedo', 'Av. Pasoancho # 66-20 Casa 12', 'Cali',         3.451647, -76.531985, '3156321987', 1, 1),
  ('1045712398', 'Santiago Mendoza Pertuz',  'Cra. 51B # 82-110 Apto 901',    'Barranquilla', 10.968540, -74.781320, '3019982211', 1, 1),
  ('1098654721', 'Laura Juliana Serrano',    'Calle 36 # 27-45 Barrio Mejoras','Bucaramanga',  7.119349, -73.122742, '3184405678', 1, 1);

-- 3. Servicios contratados
INSERT INTO servicios_publicos.servicio_contratado (cliente_id, tipo, numero_medidor, fecha_inicio, activo) VALUES
  (1, 'Acueducto', 'MED-ACU-1001', '2025-01-15', true),
  (1, 'Energía',   'MED-ENE-1002', '2025-01-15', true),
  (2, 'Acueducto', 'BOG-ACU-2001', '2025-02-10', true),
  (2, 'Gas',       'BOG-GAS-2002', '2025-02-10', true),
  (3, 'Energía',   'CAL-ENE-3001', '2025-03-05', true),
  (3, 'Acueducto', 'CAL-ACU-3002', '2025-03-05', true),
  (4, 'Energía',   'BAQ-ENE-4001', '2025-04-01', true),
  (5, 'Gas',       'BUC-GAS-5001', '2025-04-20', true),
  (5, 'Acueducto', 'BUC-ACU-5002', '2025-04-20', true);

-- 4. Seis meses de consumos (2026-06 a 2026-11) con datos climáticos históricos
-- Servicio 1: Acueducto Medellín (m³)
INSERT INTO servicios_publicos.consumo (servicio_id, periodo, fecha_lectura, lectura, temperatura_prom, precipitacion_prom) VALUES
  (1, '2026-06', '2026-06-28', 16.50, 22.10, 145.20),
  (1, '2026-07', '2026-07-28', 18.00, 22.80,  98.40),
  (1, '2026-08', '2026-08-28', 22.00, 23.40,  82.10),
  (1, '2026-09', '2026-09-28', 19.50, 22.00, 168.50),
  (1, '2026-10', '2026-10-28', 15.80, 21.30, 240.80),
  (1, '2026-11', '2026-11-28', 17.20, 21.60, 210.30),
-- Servicio 2: Energía Medellín (kWh)
  (2, '2026-06', '2026-06-28', 155.00, 22.10, 145.20),
  (2, '2026-07', '2026-07-28', 168.00, 22.80,  98.40),
  (2, '2026-08', '2026-08-28', 190.00, 23.40,  82.10),
  (2, '2026-09', '2026-09-28', 172.00, 22.00, 168.50),
  (2, '2026-10', '2026-10-28', 160.00, 21.30, 240.80),
  (2, '2026-11', '2026-11-28', 183.00, 21.60, 210.30),
-- Servicio 3: Acueducto Bogotá (m³)
  (3, '2026-06', '2026-06-27', 13.00, 14.10,  62.00),
  (3, '2026-07', '2026-07-27', 12.50, 13.80,  48.50),
  (3, '2026-08', '2026-08-27', 14.00, 14.20,  51.30),
  (3, '2026-09', '2026-09-27', 13.80, 14.50,  75.40),
  (3, '2026-10', '2026-10-27', 15.20, 14.30, 132.10),
  (3, '2026-11', '2026-11-27', 14.60, 14.40, 118.90),
-- Servicio 4: Gas Bogotá (m³)
  (4, '2026-06', '2026-06-27', 21.00, 14.10,  62.00),
  (4, '2026-07', '2026-07-27', 24.00, 13.80,  48.50),
  (4, '2026-08', '2026-08-27', 22.50, 14.20,  51.30),
  (4, '2026-09', '2026-09-27', 20.00, 14.50,  75.40),
  (4, '2026-10', '2026-10-27', 23.00, 14.30, 132.10),
  (4, '2026-11', '2026-11-27', 25.00, 14.40, 118.90),
-- Servicio 5: Energía Cali (kWh)
  (5, '2026-09', '2026-09-26', 210.00, 25.20,  89.00),
  (5, '2026-10', '2026-10-26', 195.00, 24.60, 140.20),
  (5, '2026-11', '2026-11-26', 205.00, 24.80, 128.40),
-- Servicio 7: Energía Barranquilla (kWh - mayor uso de aire acondicionado)
  (7, '2026-09', '2026-09-25', 260.00, 28.90, 112.50),
  (7, '2026-10', '2026-10-25', 245.00, 28.40, 155.00),
  (7, '2026-11', '2026-11-25', 250.00, 28.60,  94.20),
-- Servicio 8: Gas Bucaramanga (m³)
  (8, '2026-10', '2026-10-25', 16.00, 23.10, 134.00),
  (8, '2026-11', '2026-11-25', 17.50, 23.00, 121.60);

-- 5. Facturas calculadas siguiendo exactamente las estrategias del servidor:
-- Acueducto: <=20 -> lectura*3450 + 14200; >20 -> (20*3450 + (lectura-20)*3450*1.25) + 14200
-- Energía:   <=173 -> lectura*860 + 9800;  >173 -> (173*860 + (lectura-173)*860*1.20) + 9800
-- Gas:       lectura*2350 + 6500
INSERT INTO servicios_publicos.factura (consumo_id, tarifa, cargo_fijo, valor_total, fecha_emision, fecha_vencimiento, estado, fecha_pago) VALUES
  (1,  3450.00, 14200.00,  71125.00, '2026-06-29', '2026-07-15', 'pagada',    '2026-07-10 10:15:00-05'),
  (2,  3450.00, 14200.00,  76300.00, '2026-07-29', '2026-08-15', 'pagada',    '2026-08-11 14:22:00-05'),
  (3,  3450.00, 14200.00,  91825.00, '2026-08-29', '2026-09-15', 'pagada',    '2026-09-12 09:05:00-05'),
  (4,  3450.00, 14200.00,  81475.00, '2026-09-29', '2026-10-15', 'pagada',    '2026-10-14 16:40:00-05'),
  (5,  3450.00, 14200.00,  68710.00, '2026-10-29', '2026-11-15', 'pagada',    '2026-11-10 11:30:00-05'),
  (6,  3450.00, 14200.00,  73540.00, '2026-11-29', '2026-12-15', 'pendiente', NULL),
  (11,  860.00,  9800.00, 147400.00, '2026-10-29', '2026-11-15', 'pagada',    '2026-11-12 08:50:00-05'),
  (12,  860.00,  9800.00, 168900.00, '2026-11-29', '2026-12-15', 'pendiente', NULL),
  (18, 3450.00, 14200.00,  64570.00, '2026-11-28', '2026-12-14', 'pendiente', NULL),
  (24, 2350.00,  6500.00,  65250.00, '2026-11-28', '2026-12-14', 'pagada',    '2026-12-03 15:10:00-05'),
  (27,  860.00,  9800.00, 191604.00, '2026-11-27', '2026-12-13', 'pendiente', NULL),
  (30,  860.00,  9800.00, 238044.00, '2026-11-26', '2026-12-12', 'pendiente', NULL);

-- 6. PQRS abiertas y respondidas
INSERT INTO servicios_publicos.pqrs (cliente_id, servicio_id, tipo, asunto, descripcion, estado, respuesta, fecha_radicado, fecha_respuesta) VALUES
  (1, 2, 'Reclamo',    'Incremento en lectura de energía de noviembre',
   'Solicito revisión de la lectura registrada en noviembre de 2026 porque supera el promedio de los dos meses anteriores sin haber adquirido nuevos electrodomésticos.',
   'abierta', NULL, '2026-12-01 09:20:00-05', NULL),
  (2, 4, 'Petición',   'Certificado de paz y salvo de servicio de gas',
   'Requiero constancia actualizada de estado al día de las facturas del medidor BOG-GAS-2002 para trámite inmobiliario.',
   'respondida', 'Se verificó el pago oportuno de la factura del periodo 2026-11 y se remitió constancia de estado al día al titular.',
   '2026-12-02 14:10:00-05', '2026-12-04 11:00:00-05'),
  (3, 5, 'Queja',      'Fluctuaciones de voltaje en horario nocturno',
   'Durante la última semana se han presentado bajones de tensión entre las 7:00 p. m. y las 9:00 p. m. en el sector de Pasoancho.',
   'abierta', NULL, '2026-12-05 18:45:00-05', NULL),
  (4, 7, 'Sugerencia', 'Incluir comparativo climático mensual en notificaciones',
   'Sería muy útil resaltar en el resumen mensual cómo influye la temperatura promedio de Barranquilla en el uso de climatización.',
   'respondida', 'Agradecemos su sugerencia. Hemos incorporado indicadores de temperatura y precipitación promedio en el portal y reportes PDF.',
   '2026-11-20 10:30:00-05', '2026-11-25 16:15:00-05'),
  (5, 9, 'Petición',   'Verificación preventiva de medidor de acueducto',
   'Solicito inspección técnica preventiva del medidor BUC-ACU-5002 debido a humedad leve observada en la cajilla exterior.',
   'abierta', NULL, '2026-12-07 08:15:00-05', NULL);

COMMIT;

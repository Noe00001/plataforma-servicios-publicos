import { GeneradorReporteBase } from './GeneradorReporteBase.js';

export class GeneradorConsumosPdf extends GeneradorReporteBase {
  generarEnStream(writableStream, { datos, textoIa, correoCuenta }) {
    const { cliente, consumos } = datos;
    const doc = this.crearDocumento();
    doc.pipe(writableStream);

    this.dibujarEncabezadoInstitucional(doc, {
      titulo: 'REPORTE HISTÓRICO DE CONSUMOS Y CLIMA',
      subtitulo: `Suscriptor: ${cliente.nombre} (${cliente.documento}) | Ciudad: ${cliente.ciudad}`,
      correoCuenta
    });

    const x = doc.page.margins.left;
    const ancho = this.anchoUtil(doc);

    this.dibujarTituloSeccion(doc, '1. Datos del Suscriptor');
    const yCliente = doc.y;
    doc.save();
    doc.roundedRect(x, yCliente, ancho, 48, 5).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc.fillColor('#1E293B').font('SansRegular').fontSize(9)
      .text(`Titular: ${cliente.nombre}   |   Documento: ${cliente.documento}`, x + 14, yCliente + 10)
      .text(`Dirección: ${cliente.direccion} (${cliente.ciudad})   |   Registros históricos: ${consumos.length}`, x + 14, yCliente + 27);
    doc.restore();
    doc.y = yCliente + 62;

    this.dibujarTituloSeccion(doc, '2. Historial de Lecturas y Variables Meteorológicas');

    const filasTabla = (consumos || []).map((c) => ({
      periodo: c.periodo,
      servicio: `${c.tipo_servicio || 'Servicio'} (${c.numero_medidor || 'S/M'})`,
      fecha: c.fecha_lectura,
      lectura: `${c.lectura} ${c.unidad || ''}`.trim(),
      temperatura:
        c.temperatura_prom !== null && c.temperatura_prom !== undefined
          ? `${c.temperatura_prom} °C`
          : 'N/D',
      precipitacion:
        c.precipitacion_prom !== null && c.precipitacion_prom !== undefined
          ? `${c.precipitacion_prom} mm`
          : 'N/D'
    }));

    this.dibujarTabla(
      doc,
      [
        { clave: 'periodo', titulo: 'Periodo', ancho: 64, negrita: true },
        { clave: 'servicio', titulo: 'Servicio y Medidor', ancho: 158 },
        { clave: 'fecha', titulo: 'Fecha Lectura', ancho: 82 },
        { clave: 'lectura', titulo: 'Consumo', ancho: 74, alineacion: 'right', negrita: true },
        { clave: 'temperatura', titulo: 'Temp. Prom.', ancho: 68, alineacion: 'right' },
        { clave: 'precipitacion', titulo: 'Precipitación', ancho: 70, alineacion: 'right' }
      ],
      filasTabla
    );

    this.dibujarTituloSeccion(doc, '3. Análisis de Tendencia y Recomendación Energética / Hídrica');
    this.dibujarRecuadroIA(doc, textoIa);

    this.numerarPaginas(doc);
    doc.end();
  }
}

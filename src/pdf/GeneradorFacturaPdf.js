import {
  GeneradorReporteBase,
  formatearMonedaCOP,
  formatearFechaHoraBogota
} from './GeneradorReporteBase.js';

export class GeneradorFacturaPdf extends GeneradorReporteBase {
  generarEnStream(writableStream, { datos, correoCuenta }) {
    const { factura, consumo, servicio, cliente } = datos;
    const doc = this.crearDocumento();
    doc.pipe(writableStream);

    this.dibujarEncabezadoInstitucional(doc, {
      titulo: `FACTURA DE SERVICIO PÚBLICO N.° ${factura.id}`,
      subtitulo: `Periodo facturado: ${consumo.periodo} | Estado: ${factura.estado.toUpperCase()}`,
      correoCuenta
    });

    const x = doc.page.margins.left;
    const ancho = this.anchoUtil(doc);

    // Bloque 1: Datos del cliente y del servicio contratado
    this.dibujarTituloSeccion(doc, '1. Información del Suscriptor y Medidor');
    const yTarjetas = doc.y;
    const anchoCol = (ancho - 14) / 2;

    doc.save();
    doc.roundedRect(x, yTarjetas, anchoCol, 92, 5).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc.fillColor('#0F2942').font('SansBold').fontSize(9.5).text('Titular del servicio', x + 12, yTarjetas + 10);
    doc.fillColor('#1E293B').font('SansRegular').fontSize(8.8)
      .text(`Nombre: ${cliente.nombre}`, x + 12, yTarjetas + 26, { width: anchoCol - 24 })
      .text(`Documento: ${cliente.documento}`, x + 12, yTarjetas + 40)
      .text(`Dirección: ${cliente.direccion}`, x + 12, yTarjetas + 54, { width: anchoCol - 24 })
      .text(`Ciudad: ${cliente.ciudad} | Tel: ${cliente.telefono || 'N/D'}`, x + 12, yTarjetas + 68, { width: anchoCol - 24 });

    const xCol2 = x + anchoCol + 14;
    doc.roundedRect(xCol2, yTarjetas, anchoCol, 92, 5).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc.fillColor('#0F2942').font('SansBold').fontSize(9.5).text('Servicio contratado', xCol2 + 12, yTarjetas + 10);
    doc.fillColor('#1E293B').font('SansRegular').fontSize(8.8)
      .text(`Tipo de servicio: ${servicio.tipo}`, xCol2 + 12, yTarjetas + 26)
      .text(`Número de medidor: ${servicio.numero_medidor}`, xCol2 + 12, yTarjetas + 40)
      .text(`Periodo de consumo: ${consumo.periodo}`, xCol2 + 12, yTarjetas + 54)
      .text(`Fecha de lectura: ${consumo.fecha_lectura}`, xCol2 + 12, yTarjetas + 68);
    doc.restore();

    doc.y = yTarjetas + 108;

    // Bloque 2: Detalle de lectura y liquidación
    this.dibujarTituloSeccion(doc, '2. Detalle de Consumo y Liquidación Tarifaria');
    const subtotalVariable = Number((factura.valor_total - factura.cargo_fijo).toFixed(2));

    this.dibujarTabla(
      doc,
      [
        { clave: 'concepto', titulo: 'Concepto facturado', ancho: 230 },
        { clave: 'detalle', titulo: 'Detalle / Medición', ancho: 156 },
        { clave: 'valor', titulo: 'Valor (COP)', ancho: 130, alineacion: 'right', negrita: true }
      ],
      [
        {
          concepto: `Consumo medido (${servicio.tipo})`,
          detalle: `${consumo.lectura} ${consumo.unidad} (Tarifa base: ${formatearMonedaCOP(factura.tarifa)}/${consumo.unidad})`,
          valor: formatearMonedaCOP(subtotalVariable)
        },
        {
          concepto: 'Cargo fijo regulatorio mensual',
          detalle: `Servicio ${servicio.tipo}`,
          valor: formatearMonedaCOP(factura.cargo_fijo)
        },
        {
          concepto: 'VALOR TOTAL A PAGAR',
          detalle: `Vencimiento: ${factura.fecha_vencimiento}`,
          valor: formatearMonedaCOP(factura.valor_total)
        }
      ]
    );

    // Bloque 3: Contexto climático de Open-Meteo
    this.dibujarTituloSeccion(doc, '3. Contexto Climático del Periodo (Open-Meteo)');
    const tempTxt =
      consumo.temperatura_prom !== null && consumo.temperatura_prom !== undefined
        ? `${consumo.temperatura_prom} °C`
        : 'No disponible';
    const precTxt =
      consumo.precipitacion_prom !== null && consumo.precipitacion_prom !== undefined
        ? `${consumo.precipitacion_prom} mm`
        : 'No disponible';

    this.asegurarEspacio(doc, 64);
    const yClima = doc.y;
    doc.save();
    doc.roundedRect(x, yClima, ancho, 52, 5).fillAndStroke('#F0FDF4', '#86EFAC');
    doc.fillColor('#14532D').font('SansBold').fontSize(9.2)
      .text(`Variables meteorológicas registradas en ${cliente.ciudad} (${consumo.periodo})`, x + 14, yClima + 10);
    doc.fillColor('#166534').font('SansRegular').fontSize(9)
      .text(
        `Temperatura media del periodo: ${tempTxt}   |   Precipitación acumulada: ${precTxt}`,
        x + 14,
        yClima + 28
      );
    doc.restore();
    doc.y = yClima + 68;

    // Bloque 4: Estado de pago
    this.dibujarTituloSeccion(doc, '4. Estado de la Obligación');
    const esPagada = factura.estado === 'pagada';
    this.asegurarEspacio(doc, 60);
    const yEstado = doc.y;
    doc.save();
    doc
      .roundedRect(x, yEstado, ancho, 48, 5)
      .fillAndStroke(esPagada ? '#ECFDF5' : '#FFFBEB', esPagada ? '#6EE7B7' : '#FCD34D');
    doc
      .fillColor(esPagada ? '#065F46' : '#92400E')
      .font('SansBold')
      .fontSize(10)
      .text(
        esPagada
          ? `ESTADO: PAGADA (Fecha de pago: ${formatearFechaHoraBogota(factura.fecha_pago)})`
          : `ESTADO: PENDIENTE DE PAGO (Fecha límite: ${factura.fecha_vencimiento})`,
        x + 14,
        yEstado + 10
      );
    doc
      .fillColor('#334155')
      .font('SansRegular')
      .fontSize(8.8)
      .text(`Fecha de emisión: ${factura.fecha_emision} | Factura ID: ${factura.id}`, x + 14, yEstado + 27);
    doc.restore();

    this.numerarPaginas(doc);
    doc.end();
  }
}

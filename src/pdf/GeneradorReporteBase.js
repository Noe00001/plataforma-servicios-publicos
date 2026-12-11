import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'node:url';

const RUTA_FUENTE_REGULAR = fileURLToPath(
  new URL('../assets/fonts/SansRegular.ttf', import.meta.url)
);
const RUTA_FUENTE_BOLD = fileURLToPath(
  new URL('../assets/fonts/SansBold.ttf', import.meta.url)
);

export function formatearMonedaCOP(valor) {
  const num = Number(valor || 0);
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

export function formatearFechaHoraBogota(fecha = new Date()) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(d.getTime())) return String(fecha || 'N/D');
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(d);
}

export class GeneradorReporteBase {
  crearDocumento() {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 48, bottom: 54, left: 48, right: 48 },
      bufferPages: true,
      info: {
        Creator: 'Plataforma de Servicios Públicos - srv-reportes',
        Producer: 'pdfkit'
      }
    });

    doc.registerFont('SansRegular', RUTA_FUENTE_REGULAR);
    doc.registerFont('SansBold', RUTA_FUENTE_BOLD);
    doc.font('SansRegular');
    return doc;
  }

  anchoUtil(doc) {
    return doc.page.width - doc.page.margins.left - doc.page.margins.right;
  }

  limiteInferior(doc) {
    return doc.page.height - doc.page.margins.bottom;
  }

  asegurarEspacio(doc, altoRequerido) {
    if (doc.y + altoRequerido > this.limiteInferior(doc)) {
      doc.addPage();
      return true;
    }
    return false;
  }

  dibujarEncabezadoInstitucional(doc, { titulo, subtitulo, correoCuenta }) {
    const x = doc.page.margins.left;
    const ancho = this.anchoUtil(doc);

    doc.save();
    doc.roundedRect(x, 42, ancho, 66, 6).fill('#0F2942');

    doc
      .fillColor('#93C5FD')
      .font('SansBold')
      .fontSize(9)
      .text('PLATAFORMA DE SERVICIOS PÚBLICOS | MICROSERVICIOS', x + 16, 52, {
        width: ancho - 32
      });

    doc
      .fillColor('#FFFFFF')
      .font('SansBold')
      .fontSize(15)
      .text(titulo, x + 16, 66, { width: ancho - 32 });

    if (subtitulo) {
      doc
        .fillColor('#E2E8F0')
        .font('SansRegular')
        .fontSize(9)
        .text(subtitulo, x + 16, 88, { width: ancho - 32 });
    }
    doc.restore();

    const metaY = 116;
    doc
      .fillColor('#475569')
      .font('SansRegular')
      .fontSize(8.5)
      .text(`Fecha de generación (America/Bogota): ${formatearFechaHoraBogota()}`, x, metaY, {
        width: ancho / 2
      });

    doc
      .fillColor('#475569')
      .font('SansRegular')
      .fontSize(8.5)
      .text(`Cuenta solicitante: ${correoCuenta || 'N/D'}`, x + ancho / 2, metaY, {
        width: ancho / 2,
        align: 'right'
      });

    doc
      .moveTo(x, metaY + 15)
      .lineTo(x + ancho, metaY + 15)
      .strokeColor('#CBD5E1')
      .lineWidth(0.8)
      .stroke();

    doc.y = metaY + 24;
  }

  dibujarTituloSeccion(doc, texto) {
    this.asegurarEspacio(doc, 32);
    const x = doc.page.margins.left;
    doc
      .fillColor('#0F2942')
      .font('SansBold')
      .fontSize(11)
      .text(texto, x, doc.y);
    doc.moveDown(0.4);
  }

  dibujarSinRegistros(doc, mensaje = 'Sin registros disponibles para los criterios consultados.') {
    this.asegurarEspacio(doc, 46);
    const x = doc.page.margins.left;
    const ancho = this.anchoUtil(doc);
    const y = doc.y;

    doc.save();
    doc.roundedRect(x, y, ancho, 36, 4).fillAndStroke('#F8FAFC', '#CBD5E1');
    doc
      .fillColor('#475569')
      .font('SansBold')
      .fontSize(9.5)
      .text(`Sin registros: ${mensaje}`, x + 14, y + 12, { width: ancho - 28 });
    doc.restore();

    doc.y = y + 48;
  }

  dibujarRecuadroIA(doc, textoIa) {
    const x = doc.page.margins.left;
    const ancho = this.anchoUtil(doc);
    const textoLimpio = textoIa || 'El texto sugerido por IA no está disponible en este momento.';

    doc.font('SansRegular').fontSize(9.2);
    const altoTexto = doc.heightOfString(textoLimpio, {
      width: ancho - 28,
      lineGap: 2
    });
    const altoCaja = altoTexto + 38;

    this.asegurarEspacio(doc, altoCaja + 10);
    const y = doc.y;

    doc.save();
    doc.roundedRect(x, y, ancho, altoCaja, 5).fillAndStroke('#EFF6FF', '#93C5FD');
    doc.rect(x, y, 4, altoCaja).fill('#2563EB');

    doc
      .fillColor('#1E3A8A')
      .font('SansBold')
      .fontSize(9.5)
      .text('Sugerido por IA – requiere revisión humana', x + 14, y + 10, {
        width: ancho - 28
      });

    doc
      .fillColor('#1E293B')
      .font('SansRegular')
      .fontSize(9.2)
      .text(textoLimpio, x + 14, y + 25, {
        width: ancho - 28,
        lineGap: 2
      });
    doc.restore();

    doc.y = y + altoCaja + 12;
  }

  dibujarTabla(doc, columnas, filas) {
    if (!Array.isArray(filas) || filas.length === 0) {
      this.dibujarSinRegistros(doc);
      return;
    }

    const xInicial = doc.page.margins.left;
    const anchoTotal = columnas.reduce((s, c) => s + c.ancho, 0);
    const altoCabecera = 24;

    const pintarCabecera = () => {
      const yCab = doc.y;
      doc.save();
      doc.rect(xInicial, yCab, anchoTotal, altoCabecera).fill('#1E3A5F');
      let cursorX = xInicial;
      for (const col of columnas) {
        doc
          .fillColor('#FFFFFF')
          .font('SansBold')
          .fontSize(8.5)
          .text(col.titulo, cursorX + 6, yCab + 7, {
            width: col.ancho - 12,
            align: col.alineacion || 'left'
          });
        cursorX += col.ancho;
      }
      doc.restore();
      doc.y = yCab + altoCabecera;
    };

    this.asegurarEspacio(doc, altoCabecera + 26);
    pintarCabecera();

    filas.forEach((fila, indice) => {
      doc.font('SansRegular').fontSize(8.5);
      let altoMaximoCelda = 14;

      for (const col of columnas) {
        const valor = String(fila[col.clave] ?? 'N/D');
        const alto = doc.heightOfString(valor, { width: col.ancho - 12 });
        if (alto > altoMaximoCelda) {
          altoMaximoCelda = alto;
        }
      }

      const altoFila = altoMaximoCelda + 12;
      if (doc.y + altoFila > this.limiteInferior(doc)) {
        doc.addPage();
        pintarCabecera();
      }

      const yFila = doc.y;
      doc.save();
      doc
        .rect(xInicial, yFila, anchoTotal, altoFila)
        .fill(indice % 2 === 0 ? '#FFFFFF' : '#F8FAFC');

      doc
        .moveTo(xInicial, yFila + altoFila)
        .lineTo(xInicial + anchoTotal, yFila + altoFila)
        .strokeColor('#E2E8F0')
        .lineWidth(0.5)
        .stroke();

      let cursorX = xInicial;
      for (const col of columnas) {
        const valor = String(fila[col.clave] ?? 'N/D');
        doc
          .fillColor('#1E293B')
          .font(col.negrita ? 'SansBold' : 'SansRegular')
          .fontSize(8.5)
          .text(valor, cursorX + 6, yFila + 6, {
            width: col.ancho - 12,
            align: col.alineacion || 'left'
          });
        cursorX += col.ancho;
      }
      doc.restore();
      doc.y = yFila + altoFila;
    });

    doc.moveDown(0.8);
  }

  numerarPaginas(doc) {
    const rango = doc.bufferedPageRange();
    const total = rango.count;

    for (let i = 0; i < total; i += 1) {
      doc.switchToPage(rango.start + i);
      const margenInferiorOriginal = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;

      const x = doc.page.margins.left;
      const ancho = this.anchoUtil(doc);
      const yPie = doc.page.height - 34;

      doc.save();
      doc
        .moveTo(x, yPie - 6)
        .lineTo(x + ancho, yPie - 6)
        .strokeColor('#CBD5E1')
        .lineWidth(0.6)
        .stroke();

      doc
        .fillColor('#64748B')
        .font('SansRegular')
        .fontSize(8)
        .text(
          'Plataforma de Servicios Públicos | Documento informativo oficial',
          x,
          yPie,
          { width: ancho * 0.65, lineBreak: false }
        );

      doc
        .fillColor('#334155')
        .font('SansBold')
        .fontSize(8)
        .text(`Página ${i + 1} de ${total}`, x + ancho * 0.65, yPie, {
          width: ancho * 0.35,
          align: 'right',
          lineBreak: false
        });
      doc.restore();

      doc.page.margins.bottom = margenInferiorOriginal;
    }
  }
}

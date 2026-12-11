import {
  GeneradorReporteBase,
  formatearFechaHoraBogota
} from './GeneradorReporteBase.js';

export class GeneradorPqrsPdf extends GeneradorReporteBase {
  generarEnStream(writableStream, { pqrs, borradoresIa, correoCuenta }) {
    const lista = Array.isArray(pqrs) ? pqrs : [];
    const abiertas = lista.filter((p) => p.estado === 'abierta');
    const respondidas = lista.filter((p) => p.estado === 'respondida');

    const doc = this.crearDocumento();
    doc.pipe(writableStream);

    this.dibujarEncabezadoInstitucional(doc, {
      titulo: 'CONSOLIDADO DE PQRS Y BORRADORES DE ATENCIÓN',
      subtitulo: `Total radicadas: ${lista.length} | Abiertas: ${abiertas.length} | Respondidas: ${respondidas.length}`,
      correoCuenta
    });

    this.dibujarTituloSeccion(doc, '1. Resumen General de Solicitudes (PQRS)');

    const filas = lista.map((p) => ({
      id: `#${p.id}`,
      tipo: p.tipo,
      cliente: `${p.cliente_nombre || `Cliente ${p.cliente_id}`}${p.tipo_servicio ? ` (${p.tipo_servicio})` : ''}`,
      asunto: p.asunto,
      estado: p.estado.toUpperCase(),
      fecha: formatearFechaHoraBogota(p.fecha_radicado).slice(0, 10)
    }));

    this.dibujarTabla(
      doc,
      [
        { clave: 'id', titulo: 'ID', ancho: 38, negrita: true },
        { clave: 'tipo', titulo: 'Tipo', ancho: 68 },
        { clave: 'cliente', titulo: 'Cliente / Servicio', ancho: 132 },
        { clave: 'asunto', titulo: 'Asunto', ancho: 148 },
        { clave: 'estado', titulo: 'Estado', ancho: 68, negrita: true },
        { clave: 'fecha', titulo: 'Radicado', ancho: 62 }
      ],
      filas
    );

    if (abiertas.length > 0) {
      this.dibujarTituloSeccion(
        doc,
        '2. Casos Abiertos con Borrador de Respuesta Asistido por IA'
      );

      for (const caso of abiertas) {
        this.asegurarEspacio(doc, 70);
        const x = doc.page.margins.left;
        const ancho = this.anchoUtil(doc);

        doc
          .fillColor('#0F2942')
          .font('SansBold')
          .fontSize(9.5)
          .text(
            `PQRS #${caso.id} - [${caso.tipo}] ${caso.asunto} - ${caso.cliente_nombre || `Cliente ${caso.cliente_id}`}`,
            x,
            doc.y,
            { width: ancho }
          );

        doc
          .fillColor('#334155')
          .font('SansRegular')
          .fontSize(8.8)
          .text(`Descripción del usuario: ${caso.descripcion}`, x, doc.y + 3, {
            width: ancho
          });

        doc.moveDown(0.4);
        this.dibujarRecuadroIA(doc, borradoresIa?.[caso.id]);
      }
    }

    this.numerarPaginas(doc);
    doc.end();
  }
}

import { Factura } from '../models/Factura.js';
import { FacturaRepository } from '../repositories/FacturaRepository.js';
import { ConsumoRepository } from '../repositories/ConsumoRepository.js';
import { ClienteRepository } from '../repositories/ClienteRepository.js';
import { TarifaRepository } from '../repositories/TarifaRepository.js';
import { calcularValorTotalFactura } from './tarifas/index.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';

function obtenerFechasFacturacion() {
  const hoy = new Date();
  const fechaEmision = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota'
  }).format(hoy);

  const vencimiento = new Date(hoy.getTime() + 15 * 24 * 60 * 60 * 1000);
  const fechaVencimiento = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota'
  }).format(vencimiento);

  return { fechaEmision, fechaVencimiento };
}

export class FacturaService {
  #facturaRepo;
  #consumoRepo;
  #clienteRepo;
  #tarifaRepo;

  constructor({
    facturaRepo = new FacturaRepository(),
    consumoRepo = new ConsumoRepository(),
    clienteRepo = new ClienteRepository(),
    tarifaRepo = new TarifaRepository()
  } = {}) {
    this.#facturaRepo = facturaRepo;
    this.#consumoRepo = consumoRepo;
    this.#clienteRepo = clienteRepo;
    this.#tarifaRepo = tarifaRepo;
  }

  async listarTodas() {
    const facturas = await this.#facturaRepo.listarTodas();
    return facturas.map((f) => f.toJSON());
  }

  async listarPorCliente(clienteId) {
    const cliente = await this.#clienteRepo.buscarActivoPorId(clienteId);
    if (!cliente) {
      throw new NotFoundError('Cliente no encontrado');
    }
    const facturas = await this.#facturaRepo.listarPorCliente(clienteId);
    return facturas.map((f) => f.toJSON());
  }

  async obtenerDetalle(facturaId) {
    const detalle = await this.#facturaRepo.obtenerDetalleCompleto(facturaId);
    if (!detalle) {
      throw new NotFoundError('Factura no encontrada');
    }
    return detalle;
  }

  async generar(datos) {
    // Regla crítica: se descarta cualquier valor_total, tarifa o estado enviado por el cliente
    const rawConsumoId = datos?.consumoId ?? datos?.consumo_id;
    const consumoId = Number(rawConsumoId);
    if (!Number.isInteger(consumoId) || consumoId <= 0) {
      throw new ValidationError(
        'consumoId',
        'El identificador consumoId debe ser un número entero positivo'
      );
    }

    const contexto = await this.#consumoRepo.buscarConServicioPorId(consumoId);
    if (!contexto || Number(contexto.cliente_estado) === 0) {
      throw new ValidationError('consumoId', 'El consumo indicado no existe');
    }

    const facturaExistente = await this.#facturaRepo.buscarPorConsumoId(consumoId);
    if (facturaExistente) {
      throw new ConflictError('El consumo indicado ya fue facturado previamente', 'consumoId');
    }

    const tarifaConfig = await this.#tarifaRepo.obtenerPorTipo(contexto.tipo_servicio);
    const valorTotal = calcularValorTotalFactura({
      tipo: contexto.tipo_servicio,
      lectura: Number(contexto.lectura),
      valorUnidad: tarifaConfig.valorUnidad,
      cargoFijo: tarifaConfig.cargoFijo
    });

    const { fechaEmision, fechaVencimiento } = obtenerFechasFacturacion();

    const nuevaFactura = new Factura({
      consumoId,
      tarifa: tarifaConfig.valorUnidad,
      cargoFijo: tarifaConfig.cargoFijo,
      valorTotal,
      fechaEmision,
      fechaVencimiento,
      estado: 'pendiente'
    });

    const creada = await this.#facturaRepo.crearEnTransaccion(nuevaFactura);
    return {
      ...creada.toJSON(),
      periodo: contexto.periodo,
      lectura: Number(contexto.lectura),
      tipo_servicio: contexto.tipo_servicio,
      numero_medidor: contexto.numero_medidor
    };
  }

  async pagar(facturaId) {
    const existente = await this.#facturaRepo.buscarPorId(facturaId);
    if (!existente) {
      throw new NotFoundError('Factura no encontrada');
    }
    if (existente.estado === 'pagada') {
      throw new ConflictError('La factura ya se encuentra pagada');
    }

    const pagada = await this.#facturaRepo.marcarComoPagada(facturaId);
    if (!pagada) {
      throw new ConflictError('La factura ya se encuentra pagada');
    }
    return pagada.toJSON();
  }
}

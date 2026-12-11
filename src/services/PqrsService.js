import { Pqrs } from '../models/Pqrs.js';
import { PqrsRepository } from '../repositories/PqrsRepository.js';
import { ClienteRepository } from '../repositories/ClienteRepository.js';
import { ServicioRepository } from '../repositories/ServicioRepository.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';

export class PqrsService {
  #pqrsRepo;
  #clienteRepo;
  #servicioRepo;

  constructor({
    pqrsRepo = new PqrsRepository(),
    clienteRepo = new ClienteRepository(),
    servicioRepo = new ServicioRepository()
  } = {}) {
    this.#pqrsRepo = pqrsRepo;
    this.#clienteRepo = clienteRepo;
    this.#servicioRepo = servicioRepo;
  }

  async listar(clienteId = null) {
    const lista = await this.#pqrsRepo.listarTodas(clienteId);
    return lista.map((p) => p.toJSON());
  }

  async obtenerPorId(id) {
    const pqrs = await this.#pqrsRepo.buscarPorId(id);
    if (!pqrs) {
      throw new NotFoundError('PQRS no encontrada');
    }
    return pqrs.toJSON();
  }

  async crear(datos) {
    // El estado siempre nace 'abierta' en el servidor; se descartan estado y respuesta del body
    const nueva = new Pqrs({
      clienteId: datos?.cliente_id ?? datos?.clienteId,
      servicioId: datos?.servicio_id ?? datos?.servicioId ?? null,
      tipo: datos?.tipo,
      asunto: datos?.asunto,
      descripcion: datos?.descripcion,
      estado: 'abierta'
    });

    const cliente = await this.#clienteRepo.buscarActivoPorId(nueva.clienteId);
    if (!cliente) {
      throw new ValidationError('cliente_id', 'El cliente indicado no existe o está inactivo');
    }

    if (nueva.servicioId !== null) {
      const servicio = await this.#servicioRepo.buscarPorId(nueva.servicioId);
      if (!servicio || servicio.clienteId !== nueva.clienteId) {
        throw new ValidationError(
          'servicio_id',
          'El servicio indicado no existe o no pertenece al cliente'
        );
      }
    }

    const creada = await this.#pqrsRepo.crear(nueva);
    return creada.toJSON();
  }

  async responder(id, datos) {
    const actual = await this.#pqrsRepo.buscarPorId(id);
    if (!actual) {
      throw new NotFoundError('PQRS no encontrada');
    }
    if (actual.estado === 'respondida') {
      throw new ConflictError('La PQRS ya fue respondida previamente');
    }

    actual.registrarRespuesta(datos?.respuesta);
    const actualizada = await this.#pqrsRepo.responder(id, actual.respuesta);
    if (!actualizada) {
      throw new ConflictError('La PQRS ya fue respondida previamente');
    }
    return actualizada.toJSON();
  }
}

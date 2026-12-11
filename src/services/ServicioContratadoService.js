import { ServicioContratado } from '../models/ServicioContratado.js';
import { ServicioRepository } from '../repositories/ServicioRepository.js';
import { ClienteRepository } from '../repositories/ClienteRepository.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';

export class ServicioContratadoService {
  #servicioRepo;
  #clienteRepo;

  constructor({
    servicioRepo = new ServicioRepository(),
    clienteRepo = new ClienteRepository()
  } = {}) {
    this.#servicioRepo = servicioRepo;
    this.#clienteRepo = clienteRepo;
  }

  async listarTodos() {
    const lista = await this.#servicioRepo.listarTodos();
    return lista.map((s) => s.toJSON());
  }

  async listarPorCliente(clienteId) {
    const cliente = await this.#clienteRepo.buscarActivoPorId(clienteId);
    if (!cliente) {
      throw new NotFoundError('Cliente no encontrado');
    }
    const lista = await this.#servicioRepo.listarPorCliente(clienteId);
    return lista.map((s) => s.toJSON());
  }

  async crear(datos) {
    const nuevo = new ServicioContratado({
      clienteId: datos?.cliente_id ?? datos?.clienteId,
      tipo: datos?.tipo,
      numeroMedidor: datos?.numero_medidor ?? datos?.numeroMedidor,
      fechaInicio: datos?.fecha_inicio ?? datos?.fechaInicio ?? null,
      activo: datos?.activo !== undefined ? datos.activo : true
    });

    const cliente = await this.#clienteRepo.buscarActivoPorId(nuevo.clienteId);
    if (!cliente) {
      throw new ValidationError('cliente_id', 'El cliente indicado no existe o está inactivo');
    }

    if (nuevo.activo) {
      const activoExistente = await this.#servicioRepo.buscarActivoPorClienteYTipo(
        nuevo.clienteId,
        nuevo.tipo
      );
      if (activoExistente) {
        throw new ConflictError(
          `El cliente ya cuenta con un servicio activo de tipo ${nuevo.tipo}`,
          'tipo'
        );
      }
    }

    const creado = await this.#servicioRepo.crear(nuevo);
    return creado.toJSON();
  }

  async actualizar(id, datos) {
    const actual = await this.#servicioRepo.buscarPorId(id);
    if (!actual) {
      throw new NotFoundError('Servicio contratado no encontrado');
    }

    const editado = new ServicioContratado({
      id: actual.id,
      clienteId: actual.clienteId,
      tipo: datos?.tipo ?? actual.tipo,
      numeroMedidor: datos?.numero_medidor ?? datos?.numeroMedidor ?? actual.numeroMedidor,
      fechaInicio: datos?.fecha_inicio ?? datos?.fechaInicio ?? actual.fechaInicio,
      activo: datos?.activo !== undefined ? datos.activo : actual.activo
    });

    if (editado.activo) {
      const activoExistente = await this.#servicioRepo.buscarActivoPorClienteYTipo(
        editado.clienteId,
        editado.tipo,
        id
      );
      if (activoExistente) {
        throw new ConflictError(
          `El cliente ya cuenta con otro servicio activo de tipo ${editado.tipo}`,
          'tipo'
        );
      }
    }

    const guardado = await this.#servicioRepo.actualizar(id, editado);
    return guardado.toJSON();
  }

  async eliminar(id) {
    const actual = await this.#servicioRepo.buscarPorId(id);
    if (!actual) {
      throw new NotFoundError('Servicio contratado no encontrado');
    }

    const tieneAsociados = await this.#servicioRepo.tieneConsumosOFacturas(id);
    if (tieneAsociados) {
      throw new ConflictError(
        'No se puede eliminar el servicio porque registra consumos o facturas asociadas'
      );
    }

    await this.#servicioRepo.eliminar(id);
    return { mensaje: 'Servicio eliminado correctamente' };
  }
}

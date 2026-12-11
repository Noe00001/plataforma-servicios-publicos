import { Cliente } from '../models/Cliente.js';
import { ClienteRepository } from '../repositories/ClienteRepository.js';
import { ServicioRepository } from '../repositories/ServicioRepository.js';
import { ClimaAdapter } from '../adapters/ClimaAdapter.js';
import { ConflictError, NotFoundError } from '../errors/AppError.js';

export class ClienteService {
  #clienteRepo;
  #servicioRepo;
  #climaAdapter;

  constructor({
    clienteRepo = new ClienteRepository(),
    servicioRepo = new ServicioRepository(),
    climaAdapter = new ClimaAdapter()
  } = {}) {
    this.#clienteRepo = clienteRepo;
    this.#servicioRepo = servicioRepo;
    this.#climaAdapter = climaAdapter;
  }

  async listar() {
    const clientes = await this.#clienteRepo.listarActivos();
    return clientes.map((c) => c.toJSON());
  }

  async obtenerDetalle(id) {
    const cliente = await this.#clienteRepo.buscarActivoPorId(id);
    if (!cliente) {
      throw new NotFoundError('Cliente no encontrado');
    }
    const servicios = await this.#servicioRepo.listarPorCliente(id);
    return {
      ...cliente.toJSON(),
      servicios: servicios.map((s) => s.toJSON())
    };
  }

  async crear(datos, cuentaId) {
    const nuevoCliente = new Cliente({
      documento: datos?.documento,
      nombre: datos?.nombre,
      direccion: datos?.direccion,
      ciudad: datos?.ciudad,
      latitud: datos?.latitud ?? null,
      longitud: datos?.longitud ?? null,
      telefono: datos?.telefono ?? null,
      estado: 1,
      creadoPor: cuentaId
    });

    const duplicado = await this.#clienteRepo.buscarPorDocumento(nuevoCliente.documento);
    if (duplicado) {
      throw new ConflictError(
        `Ya existe un cliente registrado con el documento ${nuevoCliente.documento}`,
        'documento'
      );
    }

    if (nuevoCliente.latitud === null || nuevoCliente.longitud === null) {
      const coords = await this.#climaAdapter.geocodificarCiudad(nuevoCliente.ciudad);
      if (coords) {
        nuevoCliente.latitud = coords.latitud;
        nuevoCliente.longitud = coords.longitud;
      }
    }

    const creado = await this.#clienteRepo.crear(nuevoCliente);
    return creado.toJSON();
  }

  async actualizar(id, datos) {
    const actual = await this.#clienteRepo.buscarActivoPorId(id);
    if (!actual) {
      throw new NotFoundError('Cliente no encontrado');
    }

    const ciudadCambio =
      datos?.ciudad !== undefined &&
      String(datos.ciudad).trim().toLowerCase() !== actual.ciudad.toLowerCase();

    const actualizado = new Cliente({
      id: actual.id,
      documento: datos?.documento ?? actual.documento,
      nombre: datos?.nombre ?? actual.nombre,
      direccion: datos?.direccion ?? actual.direccion,
      ciudad: datos?.ciudad ?? actual.ciudad,
      latitud: datos?.latitud !== undefined ? datos.latitud : (ciudadCambio ? null : actual.latitud),
      longitud: datos?.longitud !== undefined ? datos.longitud : (ciudadCambio ? null : actual.longitud),
      telefono: datos?.telefono !== undefined ? datos.telefono : actual.telefono,
      estado: 1,
      creadoPor: actual.creadoPor
    });

    const duplicado = await this.#clienteRepo.buscarPorDocumento(actualizado.documento, id);
    if (duplicado) {
      throw new ConflictError(
        `Ya existe otro cliente registrado con el documento ${actualizado.documento}`,
        'documento'
      );
    }

    if (actualizado.latitud === null || actualizado.longitud === null) {
      const coords = await this.#climaAdapter.geocodificarCiudad(actualizado.ciudad);
      if (coords) {
        actualizado.latitud = coords.latitud;
        actualizado.longitud = coords.longitud;
      }
    }

    const guardado = await this.#clienteRepo.actualizar(id, actualizado);
    if (!guardado) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return guardado.toJSON();
  }

  async eliminar(id) {
    const eliminado = await this.#clienteRepo.borradoLogico(id);
    if (!eliminado) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return { mensaje: 'Cliente dado de baja correctamente' };
  }
}

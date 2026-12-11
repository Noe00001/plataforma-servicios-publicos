import { Consumo } from '../models/Consumo.js';
import { obtenerUnidadServicio } from '../models/ServicioContratado.js';
import { ConsumoRepository } from '../repositories/ConsumoRepository.js';
import { ServicioRepository } from '../repositories/ServicioRepository.js';
import { ClienteRepository } from '../repositories/ClienteRepository.js';
import { ClimaAdapter } from '../adapters/ClimaAdapter.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';

export class ConsumoService {
  #consumoRepo;
  #servicioRepo;
  #clienteRepo;
  #climaAdapter;

  constructor({
    consumoRepo = new ConsumoRepository(),
    servicioRepo = new ServicioRepository(),
    clienteRepo = new ClienteRepository(),
    climaAdapter = new ClimaAdapter()
  } = {}) {
    this.#consumoRepo = consumoRepo;
    this.#servicioRepo = servicioRepo;
    this.#clienteRepo = clienteRepo;
    this.#climaAdapter = climaAdapter;
  }

  async listarPorServicio(servicioId) {
    const servicio = await this.#servicioRepo.buscarPorId(servicioId);
    if (!servicio) {
      throw new NotFoundError('Servicio contratado no encontrado');
    }
    const consumos = await this.#consumoRepo.listarPorServicio(servicioId);
    return consumos.map((c) => ({
      ...c.toJSON(),
      unidad: obtenerUnidadServicio(servicio.tipo)
    }));
  }

  async obtenerHistorialPorCliente(clienteId) {
    const cliente = await this.#clienteRepo.buscarActivoPorId(clienteId);
    if (!cliente) {
      throw new NotFoundError('Cliente no encontrado');
    }
    const consumos = await this.#consumoRepo.listarPorCliente(clienteId);
    return {
      cliente: cliente.toJSON(),
      consumos: consumos.map((c) => {
        const json = c.toJSON();
        return {
          ...json,
          unidad: obtenerUnidadServicio(json.tipo_servicio)
        };
      })
    };
  }

  async registrar(datos) {
    const nuevoConsumo = new Consumo({
      servicioId: datos?.servicio_id ?? datos?.servicioId,
      periodo: datos?.periodo,
      fechaLectura: datos?.fecha_lectura ?? datos?.fechaLectura,
      lectura: datos?.lectura
    });

    const servicio = await this.#servicioRepo.buscarPorId(nuevoConsumo.servicioId);
    if (!servicio) {
      throw new ValidationError('servicio_id', 'El servicio contratado indicado no existe');
    }
    if (!servicio.activo) {
      throw new ConflictError('No se pueden registrar consumos sobre un servicio inactivo');
    }

    const yaExistePeriodo = await this.#consumoRepo.existeEnPeriodo(
      nuevoConsumo.servicioId,
      nuevoConsumo.periodo
    );
    if (yaExistePeriodo) {
      throw new ConflictError(
        `Ya existe un consumo registrado para este servicio en el periodo ${nuevoConsumo.periodo}`,
        'periodo'
      );
    }

    const cliente = await this.#clienteRepo.buscarActivoPorId(servicio.clienteId);
    let latitud = cliente?.latitud ?? null;
    let longitud = cliente?.longitud ?? null;

    if ((latitud === null || longitud === null) && cliente?.ciudad) {
      const coords = await this.#climaAdapter.geocodificarCiudad(cliente.ciudad);
      if (coords) {
        latitud = coords.latitud;
        longitud = coords.longitud;
      }
    }

    const clima = await this.#climaAdapter.consultarClimaPeriodo({
      latitud,
      longitud,
      periodo: nuevoConsumo.periodo,
      fechaLectura: nuevoConsumo.fechaLectura
    });

    nuevoConsumo.temperaturaProm = clima.temperaturaPromedio;
    nuevoConsumo.precipitacionProm = clima.precipitacionPromedio;
    nuevoConsumo.fuenteExternaError = clima.errorResumen;

    const creado = await this.#consumoRepo.crear(nuevoConsumo);
    const respuesta = {
      ...creado.toJSON(),
      tipo_servicio: servicio.tipo,
      unidad: obtenerUnidadServicio(servicio.tipo),
      clima: {
        ciudad: cliente?.ciudad || null,
        temperatura_prom: creado.temperaturaProm,
        precipitacion_prom: creado.precipitacionProm,
        disponible:
          !clima.errorResumen &&
          (creado.temperaturaProm !== null || creado.precipitacionProm !== null)
      }
    };

    if (clima.errorResumen) {
      respuesta.advertencia =
        'El consumo se registró exitosamente, pero no fue posible obtener los datos climáticos de Open-Meteo.';
    }

    return respuesta;
  }

  async actualizar(id, datos) {
    const actual = await this.#consumoRepo.buscarPorId(id);
    if (!actual) {
      throw new NotFoundError('Consumo no encontrado');
    }

    const tieneFactura = await this.#consumoRepo.tieneFactura(id);
    if (tieneFactura) {
      throw new ConflictError('No se puede modificar un consumo que ya tiene factura emitida');
    }

    const editado = new Consumo({
      id: actual.id,
      servicioId: actual.servicioId,
      periodo: datos?.periodo ?? actual.periodo,
      fechaLectura: datos?.fecha_lectura ?? datos?.fechaLectura ?? actual.fechaLectura,
      lectura: datos?.lectura ?? actual.lectura,
      temperaturaProm: actual.temperaturaProm,
      precipitacionProm: actual.precipitacionProm,
      fuenteExternaError: actual.fuenteExternaError
    });

    const duplicadoPeriodo = await this.#consumoRepo.existeEnPeriodo(
      editado.servicioId,
      editado.periodo,
      id
    );
    if (duplicadoPeriodo) {
      throw new ConflictError(
        `Ya existe otro consumo para este servicio en el periodo ${editado.periodo}`,
        'periodo'
      );
    }

    const guardado = await this.#consumoRepo.actualizar(id, editado);
    return guardado.toJSON();
  }

  async eliminar(id) {
    const actual = await this.#consumoRepo.buscarPorId(id);
    if (!actual) {
      throw new NotFoundError('Consumo no encontrado');
    }

    const tieneFactura = await this.#consumoRepo.tieneFactura(id);
    if (tieneFactura) {
      throw new ConflictError('No se puede eliminar el consumo porque ya tiene una factura emitida');
    }

    await this.#consumoRepo.eliminar(id);
    return { mensaje: 'Consumo eliminado correctamente' };
  }
}

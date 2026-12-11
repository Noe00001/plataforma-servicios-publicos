export class CircuitOpenError extends Error {
  constructor(mensaje = 'Circuito abierto temporalmente por fallos repetidos en API externa') {
    super(mensaje);
    this.name = 'CircuitOpenError';
    this.noReintentar = true;
  }
}

/**
 * Patrón Circuit Breaker: protege al microservicio cuando Open-Meteo presenta
 * caídas o latencias altas (estados: CERRADO -> ABIERTO -> SEMIABIERTO).
 */
export class CircuitBreaker {
  #estado = 'CERRADO';
  #fallosConsecutivos = 0;
  #proximoIntentoEn = 0;
  #umbralFallos;
  #tiempoReinicioMs;

  constructor({ umbralFallos = 3, tiempoReinicioMs = 60000 } = {}) {
    this.#umbralFallos = Math.max(1, Number(umbralFallos) || 3);
    this.#tiempoReinicioMs = Math.max(1000, Number(tiempoReinicioMs) || 60000);
  }

  get estado() {
    if (this.#estado === 'ABIERTO' && Date.now() >= this.#proximoIntentoEn) {
      return 'SEMIABIERTO';
    }
    return this.#estado;
  }

  get fallosConsecutivos() {
    return this.#fallosConsecutivos;
  }

  async ejecutar(operacion) {
    if (this.#estado === 'ABIERTO') {
      if (Date.now() < this.#proximoIntentoEn) {
        throw new CircuitOpenError(
          `Circuit Breaker ABIERTO (${this.#fallosConsecutivos} fallos consecutivos)`
        );
      }
      this.#estado = 'SEMIABIERTO';
    }

    try {
      const resultado = await operacion();
      this.#registrarExito();
      return resultado;
    } catch (err) {
      this.#registrarFallo();
      throw err;
    }
  }

  #registrarExito() {
    this.#fallosConsecutivos = 0;
    this.#estado = 'CERRADO';
    this.#proximoIntentoEn = 0;
  }

  #registrarFallo() {
    this.#fallosConsecutivos += 1;
    if (this.#estado === 'SEMIABIERTO' || this.#fallosConsecutivos >= this.#umbralFallos) {
      this.#estado = 'ABIERTO';
      this.#proximoIntentoEn = Date.now() + this.#tiempoReinicioMs;
    }
  }
}

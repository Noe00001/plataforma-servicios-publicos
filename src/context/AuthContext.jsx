import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi.js';
import {
  guardarToken,
  limpiarToken,
  obtenerTokenGuardado
} from '../api/httpClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => obtenerTokenGuardado());
  const [perfil, setPerfil] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(Boolean(obtenerTokenGuardado()));
  const [despertandoServidor, setDespertandoServidor] = useState(false);

  const cerrarSesion = useCallback(() => {
    limpiarToken();
    setToken(null);
    setPerfil(null);
  }, []);

  const recargarPerfil = useCallback(async () => {
    const tokenActual = obtenerTokenGuardado();
    if (!tokenActual) {
      setPerfil(null);
      setCargandoSesion(false);
      return null;
    }
    try {
      setCargandoSesion(true);
      const datosPerfil = await authApi.obtenerPerfil();
      setPerfil(datosPerfil);
      return datosPerfil;
    } catch {
      cerrarSesion();
      return null;
    } finally {
      setCargandoSesion(false);
    }
  }, [cerrarSesion]);

  const completarLoginConCodigo = useCallback(async (codigo) => {
    const { token: nuevoToken } = await authApi.canjearCodigo(codigo);
    guardarToken(nuevoToken);
    setToken(nuevoToken);
    const datosPerfil = await authApi.obtenerPerfil();
    setPerfil(datosPerfil);
    return datosPerfil;
  }, []);

  const iniciarConGoogle = useCallback(() => {
    window.location.href = authApi.obtenerUrlLoginGoogle();
  }, []);

  useEffect(() => {
    if (token && !perfil) {
      recargarPerfil();
    }
  }, [token, perfil, recargarPerfil]);

  useEffect(() => {
    const manejarNoAutorizado = () => cerrarSesion();
    const manejarDespertar = (evento) => {
      setDespertandoServidor(Boolean(evento.detail?.activo));
    };
    window.addEventListener('auth:unauthorized', manejarNoAutorizado);
    window.addEventListener('api:waking', manejarDespertar);
    return () => {
      window.removeEventListener('auth:unauthorized', manejarNoAutorizado);
      window.removeEventListener('api:waking', manejarDespertar);
    };
  }, [cerrarSesion]);

  return (
    <AuthContext.Provider
      value={{
        token,
        perfil,
        autenticado: Boolean(token),
        cargandoSesion,
        despertandoServidor,
        iniciarConGoogle,
        completarLoginConCodigo,
        recargarPerfil,
        cerrarSesion
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}

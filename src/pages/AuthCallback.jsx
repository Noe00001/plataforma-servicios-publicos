import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loader } from '../components/Loader.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';

export function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completarLoginConCodigo } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');
  const canjeIniciadoRef = useRef(false);

  useEffect(() => {
    if (canjeIniciadoRef.current) return;
    canjeIniciadoRef.current = true;

    const errorParam = searchParams.get('error');
    const codigo = searchParams.get('codigo');

    if (errorParam) {
      setErrorMsg(
        errorParam === 'cancelado'
          ? 'Cancelaste el inicio de sesión con Google. Puedes intentarlo nuevamente cuando desees.'
          : 'No fue posible completar la autorización con Google.'
      );
      return;
    }

    if (!codigo) {
      setErrorMsg('No se recibió un código de autorización válido en la URL de retorno.');
      return;
    }

    completarLoginConCodigo(codigo)
      .then(() => {
        navigate('/perfil', { replace: true });
      })
      .catch((err) => {
        setErrorMsg(err.message || 'El código de un solo uso expiró o ya fue utilizado.');
      });
  }, [searchParams, completarLoginConCodigo, navigate]);

  return (
    <div className="login-page">
      <div className="login-card">
        <h2>Validando acceso OAuth 2.0</h2>
        {errorMsg ? (
          <>
            <ErrorAlert mensaje={errorMsg} />
            <div style={{ marginTop: '1rem' }}>
              <Link to="/login" className="btn btn-primary">
                Volver al inicio de sesión
              </Link>
            </div>
          </>
        ) : (
          <Loader mensaje="Canjeando código de un solo uso por token JWT…" />
        )}
      </div>
    </div>
  );
}

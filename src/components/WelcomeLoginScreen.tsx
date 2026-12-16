import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';

export interface AuthSession {
  username: string;
  role: 'tester' | 'admin';
  displayName: string;
}

const STORAGE_AVATAR_KEY = 'triageai_avatar_abg_v1';

interface WelcomeLoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export const WelcomeLoginScreen: React.FC<WelcomeLoginScreenProps> = ({
  onLoginSuccess,
}) => {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [errorAuth, setErrorAuth] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_AVATAR_KEY);
    } catch {
      return null;
    }
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        try {
          localStorage.setItem(STORAGE_AVATAR_KEY, reader.result);
        } catch {
          // Ignorar errores de cuota
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutocompletarTester = () => {
    setUsuario('tester');
    setContrasena('Triage2026!');
    setErrorAuth(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const userTrim = usuario.trim().toLowerCase();

    if (userTrim === 'tester' && contrasena === 'Triage2026!') {
      onLoginSuccess({
        username: 'tester',
        role: 'tester',
        displayName: 'Tester · Operador',
      });
      return;
    }

    if (userTrim === 'abg' && contrasena === 'Admin2026!') {
      onLoginSuccess({
        username: 'abg',
        role: 'admin',
        displayName: 'ABG · Admin',
      });
      return;
    }

    setErrorAuth('Credenciales no válidas. Verifica usuario y contraseña.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[780px] flex flex-col items-center">
        {/* Tarjeta central editorial minimalista */}
        <div className="w-full rounded-3xl border border-white/90 bg-gradient-to-br from-slate-50 via-sky-50/70 to-blue-100/60 shadow-xl shadow-slate-200/70 px-6 sm:px-14 py-12 sm:py-16 text-center">
          {/* Avatar circular discreto con opción de subir/cambiar */}
          <div className="flex flex-col items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
              aria-label="Subir foto de avatar"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Cambiar avatar"
              className="group relative w-16 h-16 rounded-full border border-slate-200/90 bg-white shadow-sm overflow-hidden flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-slate-400/50 transition-transform hover:scale-[1.03]"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Alejandro Barrenechea"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-lg font-semibold tracking-wider text-slate-800">
                  ABG
                </span>
              )}
              <span className="absolute inset-0 bg-slate-900/45 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>

            <p className="mt-5 tracking-widest text-xs text-slate-500 uppercase font-medium">
              Alejandro Barrenechea · Chile
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              Senior PreSales Engineer | AI &amp; Cloud Solutions Architect
            </p>
          </div>

          {/* Título principal serif de alto contraste */}
          <h1
            className="mt-9 sm:mt-11 text-slate-900 text-4xl sm:text-5xl font-medium tracking-tight leading-[1.12]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            <span className="block">Bienvenidos</span>
            <span className="block text-3xl sm:text-4xl text-slate-500 font-normal my-1">
              a
            </span>
            <span className="block">TriageAI · Priorizador Clínico de Derivaciones</span>
          </h1>

          {/* Formulario minimalista centrado */}
          <form
            onSubmit={handleSubmit}
            className="mt-10 max-w-[360px] w-full mx-auto space-y-3"
          >
            <input
              type="text"
              name="usuario"
              autoComplete="username"
              aria-label="Usuario"
              placeholder="Usuario"
              value={usuario}
              onChange={(e) => {
                setUsuario(e.target.value);
                if (errorAuth) setErrorAuth(null);
              }}
              className="w-full px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 bg-white border border-slate-200 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 transition-all"
            />
            <input
              type="password"
              name="contrasena"
              autoComplete="current-password"
              aria-label="Contraseña"
              placeholder="Contraseña"
              value={contrasena}
              onChange={(e) => {
                setContrasena(e.target.value);
                if (errorAuth) setErrorAuth(null);
              }}
              className="w-full px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 bg-white border border-slate-200 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 transition-all"
            />

            {errorAuth && (
              <p
                role="alert"
                className="text-xs text-red-700 bg-red-50/80 border border-red-200/80 rounded-lg px-3 py-2 text-left"
              >
                {errorAuth}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              Ingresar
            </button>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleAutocompletarTester}
                className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-500 transition-colors cursor-pointer"
              >
                Acceso Evaluador: usar credenciales tester
              </button>
            </div>
          </form>
        </div>

        {/* Footer exterior discreto */}
        <footer className="mt-8 text-center space-y-1 text-xs text-slate-400">
          <p>
            AI &amp; Data Science · Cloud Architecture · Governance &amp; Cybersecurity
          </p>
          <p>
            © 2026 Alejandro Barrenechea · ABG PSE. Todos los derechos reservados.
          </p>
        </footer>
      </div>
    </div>
  );
};

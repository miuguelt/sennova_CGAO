import React, { useState, useEffect } from 'react';
import { 
  Lightbulb, AlertCircle, CheckCircle2, Eye, EyeOff, Loader2,
  Shield, GraduationCap, Briefcase, User as UserIcon, Sparkles
} from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Input from '../ui/Input';
import DevLoginPanel from './DevLoginPanel';

const LoginScreen = ({ onLogin, onRegister, apiError: externalApiError }) => {
  const [isLogin,      setIsLogin]      = useState(true);
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [nombre,       setNombre]       = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');

  useEffect(() => {
    if (externalApiError) setError(externalApiError);
  }, [externalApiError]);

  const isSuccess = error.includes('exitoso');

  const switchMode = (login) => {
    setIsLogin(login);
    setError('');
    setPassword('');
    setShowPassword(false);
  };

  const handleTestCredential = (testEmail, testPassword) => {
    setEmail(testEmail);
    setPassword(testPassword);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError('Ingresa tu correo institucional');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Ingresa un correo institucional válido');
      return;
    }

    if (!password) {
      setError('Ingresa tu contraseña');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const result = await onLogin(cleanEmail, password);
        if (!result.success) setError(result.error);
      } else {
        if (!nombre.trim()) {
          setError('El nombre es requerido');
          setLoading(false);
          return;
        }
        const result = await onRegister({ 
          email: cleanEmail, 
          password, 
          nombre: nombre.trim(),
          rol: 'aprendiz'
        });
        if (!result.success) {
          setError(result.error);
        } else {
          switchMode(true);
          setError('Registro exitoso. Ahora puedes iniciar sesión.');
        }
      }
    } catch {
      setError('Error inesperado. Inténtalo de nuevo.');
    }

    setLoading(false);
  };

  const UserTypeCard = ({ icon: Icon, title, desc, colorCls, bgCls }) => (
    <div className="p-4 rounded-2xl border border-slate-200/80 bg-white/80 flex flex-col items-center text-center space-y-2">
      <div className={`p-2.5 rounded-xl ${bgCls} ${colorCls}`}>
        <Icon size={18} aria-hidden="true" />
      </div>
      <h4 className="text-xs font-semibold text-slate-900">{title}</h4>
      <p className="text-xs text-slate-600 leading-snug text-center">{desc}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        
        {/* Left Side: Info and User Types */}
        <div className="hidden lg:block space-y-8">
          <div className="space-y-4">
            <div className="w-14 h-14 bg-[#1e6800] rounded-2xl flex items-center justify-center mb-4 shadow-sm">
              <Lightbulb size={28} className="text-white" aria-hidden="true" />
            </div>
            <h1 className="text-4xl font-semibold text-slate-900 tracking-tight leading-tight">
              SENNOVA <span className="text-[#1e6800]">CGAO</span>
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-md">
              Gestiona proyectos, semilleros y resultados del Centro de Gestión Agroempresarial del Oriente en un solo lugar.
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <UserTypeCard 
                icon={Briefcase} 
                title="Investigador" 
                desc="Formula proyectos y registra resultados."
                colorCls="text-indigo-700"
                bgCls="bg-indigo-50"
              />
              <UserTypeCard 
                icon={GraduationCap} 
                title="Aprendiz" 
                desc="Participa en semilleros y retos."
                colorCls="text-emerald-700"
                bgCls="bg-emerald-50"
              />
              <UserTypeCard 
                icon={Shield} 
                title="Administrador" 
                desc="Supervisa el grupo y reportes."
                colorCls="text-amber-800"
                bgCls="bg-amber-50"
              />
            </div>
            <p className="text-xs text-slate-600">
              Tu perfil y permisos se asignan automáticamente según tu cuenta.
            </p>
          </div>
        </div>

        {/* Right Side: Auth Card */}
        <div className="w-full max-w-sm mx-auto">
          {/* Logo Mobile */}
          <div className="text-center mb-8 lg:hidden">
            <div className="w-14 h-14 bg-[#1e6800] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm">
              <Lightbulb size={26} className="text-white" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">SENNOVA CGAO</h1>
            <p className="text-sm text-slate-600 mt-0.5 text-center">Gestión de investigación y semilleros</p>
          </div>

          <Card className="p-8 shadow-2xl shadow-slate-200/50 border-0 ring-1 ring-slate-100">
            {/* Tab switcher */}
            <div role="tablist" aria-label="Modo de acceso" className="flex gap-1 mb-8 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
              {[
                { label: 'Ingreso', value: true },
                { label: 'Registro',    value: false },
              ].map(({ label, value }) => (
                <button
                  key={label}
                  role="tab"
                  aria-selected={isLogin === value}
                  onClick={() => switchMode(value)}
                  className={[
                    'flex-1 py-3 text-xs font-semibold uppercase tracking-wide rounded-xl transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500',
                    isLogin === value
                      ? 'bg-white text-slate-950 shadow-md border border-slate-200'
                      : 'text-slate-600 hover:text-slate-950 font-bold',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Alert */}
            {error && (
              <div
                role="alert"
                className={[
                  'mb-6 px-4 py-3 rounded-2xl text-xs font-bold flex items-start gap-3 border animate-fadeIn',
                  isSuccess
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    : 'bg-rose-50 text-rose-900 border-rose-300',
                ].join(' ')}
              >
                {isSuccess
                  ? <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                  : <AlertCircle  size={16} className="flex-shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                }
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {!isLogin && (
                <>
                  <Input
                    label="Nombre completo"
                    placeholder="Tu nombre completo"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    autoComplete="name"
                    required
                  />
                  <p className="-mt-2 text-xs leading-relaxed text-slate-600">
                    El registro público crea cuentas de aprendiz. Para una cuenta de investigador, solicite acceso al administrador.
                  </p>
                </>
              )}

              <Input
                label="Correo institucional"
                type="email"
                placeholder="nombre@sena.edu.co"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

              <Input
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                required
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="text-slate-400 hover:text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />

              <Button
                type="submit"
                variant="sena"
                size="lg"
                className="w-full h-14 text-sm font-semibold uppercase tracking-wide shadow-xl shadow-emerald-500/20"
                disabled={loading}
              >
                {loading && <Loader2 size={18} className="animate-spin mr-2" aria-hidden="true" />}
                {isLogin ? 'Iniciar Sesión' : 'Unirse Ahora'}
              </Button>
            </form>
            {isLogin && import.meta.env.DEV && (
              <div className="mt-6 border-t border-slate-100 pt-6">
                <DevLoginPanel onSelect={handleTestCredential} />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;

import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UnsavedChangesProvider, useUnsavedChangesGuard } from './context/UnsavedChangesContext';
import Navbar from './components/layout/Navbar';
import SectionTabs from './components/layout/SectionTabs';
import LoginScreen from './components/auth/LoginScreen';
import DashboardModule from './components/dashboard/DashboardModule';
import ProyectosModule from './components/projects/ProyectosModule';
import InvestigadoresModule from './components/users/InvestigadoresModule';
import ProductosModule from './components/products/ProductosModule';
import GrupoModule from './components/groups/GrupoModule';
import SemillerosModule from './components/seedbeds/SemillerosModule';
import ConvocatoriasModule from './components/calls/ConvocatoriasModule';
import ReportesModule from './components/reports/ReportesModule';
import ConfiguracionModule from './components/settings/ConfiguracionModule';
import CronogramaModule from './components/deliverables/CronogramaModule';
import PresupuestoModule from './components/projects/PresupuestoModule';
import RetosModule from './components/ideas/RetosModule';
import CVLACAdminModule from './components/admin/CVLACAdminModule';
import AuditoriaModule from './components/admin/AuditoriaModule';
import DocumentCenterModule from './components/admin/DocumentCenterModule';
import PerfilModule from './components/profile/PerfilModule';
import NotificacionesModule from './components/notifications/NotificacionesModule';
import AprendicesModule from './components/users/AprendicesModule';
import MensajeriaModule from './components/messages/MensajeriaModule';
import GlobalSearch from './components/common/GlobalSearch';
import ErrorBoundary from './components/common/ErrorBoundary';
import { Toaster, toast } from 'react-hot-toast';
import { subscribeToDataRefresh } from './utils/dataRefresh';
import { canAccessModule, canStartModuleAction, canUseGlobalSearch, getHomeModule, resolveAccessibleModule } from './lib/roleAccess';

const KNOWN_MODULES = new Set([
  'dashboard', 'perfil', 'proyectos', 'mis-proyectos', 'investigadores',
  'aprendices', 'productos', 'mis-productos', 'grupos', 'semilleros',
  'convocatorias', 'reportes', 'configuracion', 'cronograma', 'presupuesto',
  'retos', 'notificaciones', 'mensajes', 'cvlac_admin', 'cvlac-admin',
  'auditoria', 'documentos', 'repositorio',
]);

function readModuleFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim();
  return KNOWN_MODULES.has(raw) ? raw : null;
}

function writeModuleHash(view, { replace = false } = {}) {
  const nextHash = `#/${view}`;
  if (window.location.hash === nextHash) return;
  if (replace) {
    window.history.replaceState(null, '', nextHash);
  } else {
    window.location.hash = nextHash;
  }
}

function AppContent() {
  const { currentUser, loading, login, register, logout, updateUser, apiError } = useAuth();
  const guard = useUnsavedChangesGuard();
  const [currentView, setCurrentView] = useState(() => {
    const hashView = readModuleFromHash();
    if (hashView && currentUser?.rol) {
      return resolveAccessibleModule(currentUser.rol, hashView);
    }
    return getHomeModule(currentUser?.rol);
  });
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => subscribeToDataRefresh(() => {
    setDataVersion((version) => version + 1);
  }), []);

  useEffect(() => {
    if (!currentUser?.rol) return;
    const hashView = readModuleFromHash();
    if (hashView) {
      const resolved = resolveAccessibleModule(currentUser.rol, hashView);
      if (resolved !== currentView) {
        setCurrentView(resolved);
      }
      if (resolved !== hashView) {
        writeModuleHash(resolved, { replace: true });
      }
    } else if (!canAccessModule(currentUser.rol, currentView)) {
      const home = getHomeModule(currentUser.rol);
      setCurrentView(home);
      writeModuleHash(home, { replace: true });
    } else {
      writeModuleHash(currentView, { replace: true });
    }
    // Sync only on user role/session changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.rol]);

  useEffect(() => {
    if (!currentUser?.rol) return;
    const onHashChange = () => {
      const hashView = readModuleFromHash();
      if (!hashView) return;
      const nextView = resolveAccessibleModule(currentUser.rol, hashView);
      if (nextView === currentView) {
        if (nextView !== hashView) writeModuleHash(nextView, { replace: true });
        return;
      }
      guard.requestLeave(() => {
        setCurrentView(nextView);
        if (nextView !== hashView) writeModuleHash(nextView, { replace: true });
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [currentUser?.rol, currentView, guard]);

  const onNotify = (message, type = 'success') => {
    if (type === 'success') toast.success(message);
    else if (type === 'error') toast.error(message);
    else toast(message);
  };

  useEffect(() => {
    const onKeydown = (event) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      const canOpenPalette = canUseGlobalSearch(currentUser?.rol) || currentUser?.rol === 'aprendiz';

      if (key === 'k' && canUseGlobalSearch(currentUser?.rol)) {
        event.preventDefault();
        setIsSearchOpen(true);
      }

      if (key === 'j' && canOpenPalette) {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [currentUser?.rol]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center gap-4 text-white">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Cargando SENNOVA CGAO...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLogin={login}
        onRegister={register}
        apiError={apiError}
      />
    );
  }

  const commitView = (nextView) => {
    setCurrentView(nextView);
    writeModuleHash(nextView);
  };

  const navigateTo = (view) => {
    const nextView = resolveAccessibleModule(currentUser?.rol, view);
    if (nextView !== currentView) guard.requestLeave(() => commitView(nextView));
  };

  const handleModuleAction = ({ module, form, initialData = null }) => {
    if (!canStartModuleAction(currentUser?.rol, module, form)) return;
    guard.requestLeave(() => {
      setPendingAction({ module, form, initialData });
      commitView(resolveAccessibleModule(currentUser?.rol, module));
    });
  };

  const handleActionHandled = () => {
    setPendingAction(null);
  };

  const handleSearchNavigate = (result) => {
    const routeByType = {
      proyecto: 'proyectos',
      proyectos: 'proyectos',
      investigador: 'investigadores',
      investigadores: 'investigadores',
      grupo: 'grupos',
      grupos: 'grupos',
      producto: 'productos',
      productos: 'productos',
      mensaje: 'mensajes',
      mensajes: 'mensajes',
    };

    const routeByUrl = {
      '/proyectos': 'proyectos',
      '/investigadores': 'investigadores',
      '/grupos': 'grupos',
      '/productos': 'productos',
      '/mensajes': 'mensajes',
    };

    const nextView = routeByUrl[result?.url] || routeByType[result?.type] || 'grupos';
    navigateTo(nextView);
  };

  const renderView = () => {
    const props = { currentUser, onNotify, onNavigate: navigateTo, onModuleAction: handleModuleAction };
    const actionFor = (module) => (pendingAction?.module === module ? { form: pendingAction.form, data: pendingAction.initialData } : undefined);
    const rol = currentUser?.rol;
    const renderDashboard = () => (
      <DashboardModule
        {...props}
        onOpenSearch={canUseGlobalSearch(rol) ? () => setIsSearchOpen(true) : undefined}
        onNewProject={() => handleModuleAction({ module: 'proyectos', form: 'create' })}
        onModuleAction={handleModuleAction}
      />
    );

    if (!canAccessModule(rol, currentView)) {
      return renderDashboard();
    }
    
    switch (currentView) {
      default:
      case 'dashboard':      return renderDashboard();
      case 'perfil':         return <PerfilModule {...props} onUpdateUser={updateUser} />;
      case 'proyectos':      return <ProyectosModule {...props} refreshVersion={dataVersion} initialAction={actionFor('proyectos')} onActionHandled={handleActionHandled} />;
      case 'mis-proyectos':  return <ProyectosModule {...props} refreshVersion={dataVersion} initialAction={actionFor('mis-proyectos')} onActionHandled={handleActionHandled} />;
      case 'investigadores': return <InvestigadoresModule {...props} />;
      case 'aprendices':     return <AprendicesModule {...props} />;
      case 'productos':      return <ProductosModule {...props} initialAction={actionFor('productos')} onActionHandled={handleActionHandled} />;
      case 'mis-productos':  return <ProductosModule {...props} initialAction={actionFor('mis-productos')} onActionHandled={handleActionHandled} />;
      case 'grupos':         return <GrupoModule {...props} refreshVersion={dataVersion} initialAction={actionFor('grupos')} onActionHandled={handleActionHandled} />;
      case 'semilleros':     return <SemillerosModule {...props} initialAction={actionFor('semilleros')} onActionHandled={handleActionHandled} />;
      case 'convocatorias':  return <ConvocatoriasModule {...props} initialAction={actionFor('convocatorias')} onActionHandled={handleActionHandled} />;
      case 'reportes':       return <ReportesModule {...props} />;
      case 'configuracion':  return <ConfiguracionModule {...props} onUpdateUser={updateUser} />;
      case 'cronograma':     return <CronogramaModule {...props} initialAction={actionFor('cronograma')} onActionHandled={handleActionHandled} />;
      case 'presupuesto':    return <PresupuestoModule {...props} initialAction={actionFor('presupuesto')} onActionHandled={handleActionHandled} />;
      case 'retos':          return <RetosModule {...props} initialAction={actionFor('retos')} onActionHandled={handleActionHandled} onModuleAction={handleModuleAction} />;
      case 'notificaciones': return <NotificacionesModule {...props} />;
      case 'mensajes':       return <MensajeriaModule {...props} initialAction={actionFor('mensajes')} onActionHandled={handleActionHandled} />;
      case 'cvlac_admin':    return <CVLACAdminModule {...props} />;
      case 'cvlac-admin':    return <CVLACAdminModule {...props} />;
      case 'auditoria':      return <AuditoriaModule {...props} />;
      case 'documentos':     return <DocumentCenterModule {...props} />;
      case 'repositorio':    return <DocumentCenterModule {...props} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-md bg-white px-4 py-2 text-sm font-bold text-slate-900 shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido principal
      </a>
      <Navbar
        key={`navbar-${dataVersion}`}
        currentUser={currentUser} 
        currentModule={currentView} 
        onNavigate={navigateTo} 
        onModuleAction={handleModuleAction}
        onLogout={() => guard.requestLeave(logout)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenQuickActions={() => setIsSearchOpen(true)}
      />
      <main id="main-content" tabIndex={-1} className="w-full max-w-none mx-0 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-20 lg:pb-12 print:max-w-none print:p-0 print:m-0 print:pt-0">
        <SectionTabs currentView={currentView} role={currentUser?.rol} onNavigate={navigateTo} />
        <ErrorBoundary
          key={`view-${currentView}-${['grupos', 'proyectos', 'mis-proyectos'].includes(currentView) ? 'persistente' : dataVersion}`}
          compact
          onGoHome={() => commitView(getHomeModule(currentUser?.rol))}
        >
          {renderView()}
        </ErrorBoundary>
      </main>
      {(canUseGlobalSearch(currentUser?.rol) || currentUser?.rol === 'aprendiz') && (
        <GlobalSearch
          isOpen={isSearchOpen}
          currentUser={currentUser}
          onClose={() => setIsSearchOpen(false)}
          onNavigate={handleSearchNavigate}
          onAction={handleModuleAction}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Toaster position="top-right" />
        <UnsavedChangesProvider><AppContent /></UnsavedChangesProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

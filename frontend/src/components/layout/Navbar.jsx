import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart3, Users, FolderOpen, Layers, GraduationCap,
  Calendar, Award, FileText, Settings, Menu, Bell,
  User, LogOut, Lightbulb, Search, X,
  Home, Book, Shield, MessageSquare, ArrowRight, CheckCheck, ChevronDown,
} from 'lucide-react';
import { NotificacionesAPI } from '@/api/notificaciones';
import { MensajesAPI } from '@/api/mensajes';
import { navigateNotification } from '@/utils/notificationNavigation';
import { canAccessModule, canUseGlobalSearch, getHomeModule } from '@/lib/roleAccess';
import { findSectionGroup } from './SectionTabs';

const PRIORIDAD_CLASS = {
  urgente: 'bg-rose-100 text-rose-700',
  alta: 'bg-amber-100 text-amber-800',
};

const TOP_NAV_ITEMS = [
  { id: 'dashboard', section: 'inicio', label: 'Inicio', icon: Home },
  { id: 'proyectos', section: 'proyectos', label: 'Proyectos', icon: FolderOpen },
  { id: 'grupos', section: 'grupo', label: 'Grupo', icon: Layers },
  { id: 'repositorio', section: 'recursos', label: 'Recursos', icon: Book },
];

const Navbar = ({ currentUser, onLogout, onNavigate, onModuleAction, currentModule, onOpenSearch, onOpenQuickActions }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificacionesPendientes, setNotificacionesPendientes] = useState(0);
  const [mensajesPendientes, setMensajesPendientes] = useState(0);
  const [showNotificaciones, setShowNotificaciones] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const sidebarRef = useRef(null);

  const rol = currentUser?.rol;
  const homeModule = getHomeModule(rol);
  const activeSection = findSectionGroup(currentModule)?.id || (currentModule === 'dashboard' ? 'inicio' : null);

  useEffect(() => {
    if (!currentUser) return;
    checkNotificaciones();
    checkMensajes();

    const onRealtimeSync = () => {
      checkMensajes();
      checkNotificaciones();
      if (showNotificaciones) loadNotificaciones();
    };

    window.addEventListener('sennova:mensaje_nuevo', onRealtimeSync);
    window.addEventListener('sennova:mensajes_leidos', onRealtimeSync);
    window.addEventListener('sennova:notificacion_update', onRealtimeSync);

    const id = setInterval(() => {
      checkNotificaciones();
      checkMensajes();
    }, 30_000);

    return () => {
      clearInterval(id);
      window.removeEventListener('sennova:mensaje_nuevo', onRealtimeSync);
      window.removeEventListener('sennova:mensajes_leidos', onRealtimeSync);
      window.removeEventListener('sennova:notificacion_update', onRealtimeSync);
    };
  }, [currentUser, showNotificaciones]);

  useEffect(() => {
    const onMousedown = (e) => {
      if (showNotificaciones && notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotificaciones(false);
      }
      if (profileOpen && profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (menuOpen && sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMousedown);
    return () => document.removeEventListener('mousedown', onMousedown);
  }, [showNotificaciones, profileOpen, menuOpen]);

  useEffect(() => {
    const onKeydown = (e) => {
      if (e.key !== 'Escape') return;
      if (profileOpen) setProfileOpen(false);
      if (showNotificaciones) setShowNotificaciones(false);
      if (menuOpen) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
  }, [profileOpen, showNotificaciones, menuOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const checkNotificaciones = async () => {
    try {
      const result = await NotificacionesAPI.checkPendientes();
      setNotificacionesPendientes(result.no_leidas || 0);
    } catch {}
  };

  const checkMensajes = async () => {
    try {
      const result = await MensajesAPI.getUnreadCount();
      setMensajesPendientes(result.no_leidos || 0);
    } catch {}
  };

  const loadNotificaciones = async () => {
    try {
      const result = await NotificacionesAPI.listar(null, 10);
      setNotificaciones(result || []);
    } catch {
      setNotificaciones([]);
    }
  };

  const handleToggleNotificaciones = async () => {
    if (!showNotificaciones) await loadNotificaciones();
    setShowNotificaciones((prev) => !prev);
    setProfileOpen(false);
  };

  const marcarNotificacionLeida = async (id) => {
    try {
      await NotificacionesAPI.marcarLeida(id, true);
      setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)));
      setNotificacionesPendientes((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marcando notificación:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.leida) await marcarNotificacionLeida(notif.id);
    setShowNotificaciones(false);
    navigateNotification(notif, { onNavigate, onModuleAction });
  };

  const getNotifIcon = (tipo) => {
    switch ((tipo || '').toLowerCase()) {
      case 'proyecto': return FolderOpen;
      case 'entregable':
      case 'cronograma':
      case 'convocatoria': return Calendar;
      case 'producto': return Award;
      case 'mensaje': return MessageSquare;
      case 'perfil':
      case 'cvlac': return User;
      case 'semillero':
      case 'semilleros': return GraduationCap;
      case 'grupo':
      case 'grupos': return Layers;
      case 'reto':
      case 'retos': return Lightbulb;
      case 'reporte':
      case 'reportes': return FileText;
      default: return Bell;
    }
  };

  const getRoleLabel = () => {
    switch (rol) {
      case 'admin': return 'Administrador · Líder SENNOVA';
      case 'aprendiz': return 'Aprendiz';
      case 'instructor': return 'Instructor';
      default: return 'Investigador';
    }
  };

  const topNavItems = TOP_NAV_ITEMS.filter((item) => canAccessModule(rol, item.id));

  const adminItems = [
    { id: 'cvlac-admin', label: 'Perfiles de investigadores', sub: 'CvLAC', icon: FileText },
    { id: 'auditoria', label: 'Registro de actividad', sub: 'Auditoría', icon: Shield },
    { id: 'configuracion', label: 'Configuración', sub: 'Sistema', icon: Settings },
  ].filter((item) => canAccessModule(rol, item.id));

  const mobileDrawerGroups = [
    {
      label: 'Principal',
      items: [
        { id: 'dashboard', label: 'Inicio', icon: Home },
        { id: 'perfil', label: 'Mi perfil', icon: User },
        { id: 'notificaciones', label: 'Notificaciones', icon: Bell },
      ],
    },
    {
      label: 'Proyectos',
      items: [
        { id: 'proyectos', label: 'Proyectos', icon: FolderOpen },
        { id: 'cronograma', label: 'Cronograma', icon: Calendar },
        { id: 'productos', label: 'Resultados', icon: Award },
        { id: 'retos', label: 'Retos', icon: Lightbulb },
        { id: 'convocatorias', label: 'Convocatorias', icon: Calendar },
      ],
    },
    {
      label: 'Grupo',
      items: [
        { id: 'grupos', label: 'Resumen del grupo', icon: Layers },
        { id: 'semilleros', label: 'Semilleros', icon: GraduationCap },
        { id: 'investigadores', label: 'Investigadores', icon: Users },
        { id: 'aprendices', label: 'Aprendices', icon: GraduationCap },
      ],
    },
    {
      label: 'Recursos',
      items: [
        { id: 'repositorio', label: 'Documentos', icon: Book },
        { id: 'reportes', label: 'Reportes', icon: FileText },
      ],
    },
    ...(adminItems.length > 0 ? [{ label: 'Administración', items: adminItems }] : []),
  ]
    .map((group) => ({ ...group, items: group.items.filter((item) => canAccessModule(rol, item.id)) }))
    .filter((group) => group.items.length > 0);

  const bottomNavItems = [
    { id: homeModule, section: homeModule === 'dashboard' ? 'inicio' : 'grupo', label: 'Inicio', icon: Home },
    canAccessModule(rol, 'proyectos') && { id: 'proyectos', section: 'proyectos', label: 'Proyectos', icon: FolderOpen },
    canAccessModule(rol, 'grupos') && { id: 'grupos', section: 'grupo', label: 'Grupo', icon: Layers },
    canAccessModule(rol, 'mensajes') && { id: 'mensajes', label: 'Mensajes', icon: MessageSquare, badge: mensajesPendientes },
    { id: 'menu', label: 'Más', icon: Menu, isToggle: true },
  ].filter(Boolean);

  const handleOpenCommand = () => {
    if (onOpenSearch && canUseGlobalSearch(rol)) onOpenSearch();
    else if (onOpenQuickActions) onOpenQuickActions();
  };

  return (
    <>
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40">
        <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate(homeModule)}
              className="flex items-center gap-2.5 flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg"
              title="Ir al inicio"
            >
              <div className="w-8 h-8 bg-[#1e6800] rounded-lg flex items-center justify-center flex-shrink-0">
                <Lightbulb size={18} className="text-white" aria-hidden="true" />
              </div>
              <div className="leading-tight hidden sm:block text-left">
                <p className="font-semibold text-slate-900 text-sm tracking-tight">SENNOVA</p>
                <p className="text-xs text-slate-500 font-medium">CGAO</p>
              </div>
            </button>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Navegación principal">
              {topNavItems.map(({ id, section, label, icon: Icon }) => {
                const active = activeSection === section || currentModule === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onNavigate(id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      active
                        ? 'bg-emerald-50 text-emerald-900'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {(canUseGlobalSearch(rol) || onOpenQuickActions) && (
              <button
                type="button"
                onClick={handleOpenCommand}
                aria-label="Buscar o crear"
                title="Buscar o crear (Ctrl+K)"
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-600 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <Search size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Buscar o crear…</span>
                <kbd className="hidden xl:inline-flex px-1.5 py-0.5 bg-white text-slate-600 rounded text-xs font-medium border border-slate-200">⌘K</kbd>
              </button>
            )}

            {canAccessModule(rol, 'mensajes') && (
              <button
                type="button"
                onClick={() => onNavigate('mensajes')}
                className={`hidden sm:inline-flex relative p-2 rounded-lg transition-colors ${
                  currentModule === 'mensajes'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
                title="Mensajes"
                aria-label="Mensajes"
              >
                <MessageSquare size={18} aria-hidden="true" />
                {mensajesPendientes > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-emerald-700 text-white text-[10px] font-semibold rounded-full flex items-center justify-center leading-none">
                    {mensajesPendientes > 9 ? '9+' : mensajesPendientes}
                  </span>
                )}
              </button>
            )}

            {canAccessModule(rol, 'notificaciones') && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={handleToggleNotificaciones}
                  className={`relative p-2 rounded-lg transition-colors ${
                    showNotificaciones
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  title="Notificaciones"
                  aria-label="Notificaciones"
                >
                  <Bell size={18} aria-hidden="true" />
                  {notificacionesPendientes > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-rose-600 text-white text-[10px] font-semibold rounded-full flex items-center justify-center leading-none">
                      {notificacionesPendientes > 9 ? '9+' : notificacionesPendientes}
                    </span>
                  )}
                </button>

                {showNotificaciones && (
                  <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 text-xs">Notificaciones</h3>
                        {notificacionesPendientes > 0 && (
                          <span className="bg-emerald-100 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-full">
                            {notificacionesPendientes} nuevas
                          </span>
                        )}
                      </div>
                      {notificacionesPendientes > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await NotificacionesAPI.marcarTodasLeidas();
                              setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
                              setNotificacionesPendientes(0);
                            } catch (e) {
                              console.error('Error al marcar todas:', e);
                            }
                          }}
                          className="text-xs text-emerald-700 font-medium hover:underline flex items-center gap-1"
                        >
                          <CheckCheck size={12} /> Marcar leídas
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notificaciones.length === 0 ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                          <Bell size={28} className="mx-auto text-slate-300 mb-2" />
                          Sin notificaciones recientes
                        </div>
                      ) : (
                        notificaciones.map((n) => {
                          const IconComp = getNotifIcon(n.entidad_tipo || n.tipo);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                                !n.leida ? 'bg-emerald-50/40' : ''
                              }`}
                              onClick={() => handleNotificationClick(n)}
                            >
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                                !n.leida ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                <IconComp size={15} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-slate-900 break-words">{n.titulo}</p>
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.mensaje || n.titulo}</p>
                                <div className="flex items-center justify-between mt-1.5">
                                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORIDAD_CLASS[n.prioridad] ?? 'bg-slate-100 text-slate-700'}`}>
                                    {n.prioridad}
                                  </span>
                                  <span className="text-xs text-slate-500">
                                    {new Date(n.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                    <div className="p-2 border-t border-slate-100 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => { setShowNotificaciones(false); onNavigate('notificaciones'); }}
                        className="w-full py-2 px-3 text-center text-xs font-medium text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                      >
                        <span>Ver todas las notificaciones</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-label="Menú de usuario"
                onClick={() => { setProfileOpen((prev) => !prev); setShowNotificaciones(false); }}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <div className="w-7 h-7 bg-[#1e6800] rounded-full flex items-center justify-center text-xs font-semibold text-white">
                  {(currentUser?.nombre || '?').charAt(0)}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-slate-800 max-w-[110px] truncate">
                  {(currentUser?.nombre || '').split(' ')[0]}
                </span>
                <ChevronDown size={13} className="hidden sm:inline text-slate-500" aria-hidden="true" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-50">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{currentUser?.nombre}</p>
                    <p className="text-xs text-slate-600">{getRoleLabel()}</p>
                  </div>

                  {canAccessModule(rol, 'perfil') && (
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); onNavigate('perfil'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors"
                    >
                      <User size={15} className="text-slate-500" aria-hidden="true" />
                      <span>Mi perfil</span>
                    </button>
                  )}

                  {adminItems.length > 0 && (
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <p className="px-3 py-1 text-xs font-medium text-slate-500">Administración</p>
                      {adminItems.map(({ id, label, sub, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => { setProfileOpen(false); onNavigate(id); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-800 hover:bg-slate-100 transition-colors text-left"
                        >
                          <Icon size={15} className="text-slate-500 flex-shrink-0" aria-hidden="true" />
                          <span className="min-w-0">
                            <span className="block font-medium">{label}</span>
                            <span className="block text-xs text-slate-500">{sub}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); onLogout(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div className={`fixed inset-0 z-[60] lg:hidden transition-opacity duration-200 ${menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
        <aside ref={sidebarRef} className={`absolute top-0 left-0 bottom-0 w-[280px] bg-white shadow-2xl flex flex-col transition-transform duration-200 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-[#1e6800] rounded-full flex items-center justify-center text-sm font-semibold text-white flex-shrink-0">
                {(currentUser?.nombre || '?').charAt(0)}
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold text-sm text-slate-900 truncate">{currentUser?.nombre}</h2>
                <p className="text-xs text-slate-600 truncate">{getRoleLabel()}</p>
              </div>
            </div>
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
              <X size={18} />
            </button>
          </div>
          <div className="flex-grow overflow-y-auto p-4 space-y-5">
            {mobileDrawerGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <h3 className="px-3 py-1 text-xs font-medium text-slate-500">{group.label}</h3>
                {group.items.map(({ id, label, icon: Icon }) => {
                  const active = currentModule === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => { onNavigate(id); setMenuOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        active ? 'bg-emerald-50 text-emerald-900' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-slate-200 bg-slate-50">
            <button type="button" onClick={onLogout} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors">
              <LogOut size={17} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-[55] px-2 py-1.5 pb-safe flex items-center justify-around" aria-label="Navegación móvil">
        {bottomNavItems.map(({ id, section, label, icon: Icon, badge, isToggle }) => {
          const active = isToggle ? menuOpen : (section ? activeSection === section : currentModule === id);
          const handleClick = () => {
            if (isToggle) setMenuOpen(!menuOpen);
            else onNavigate(id);
          };
          return (
            <button
              key={id}
              type="button"
              aria-current={!isToggle && active ? 'page' : undefined}
              onClick={handleClick}
              className={`relative flex flex-col items-center gap-0.5 py-1.5 px-2 rounded-lg flex-1 max-w-[72px] transition-colors ${
                active ? 'text-emerald-800' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
              <span className="text-xs font-medium">{label}</span>
              {badge > 0 && (
                <span className="absolute top-1 right-3 min-w-[15px] h-[15px] bg-rose-600 text-white text-[10px] font-semibold rounded-full flex items-center justify-center leading-none">
                  {badge > 9 ? '!' : badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="lg:hidden h-16 pointer-events-none" />
    </>
  );
};

export default Navbar;

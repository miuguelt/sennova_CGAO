import React, { useState, useEffect } from 'react';
import { formatCalendarDate } from '../../utils/calendarDate';
import {
  Users, Briefcase, FileText, GraduationCap,
  Trophy, TrendingUp, Calendar, ArrowRight,
  Plus, Search, Filter, Activity, Zap,
  Clock, AlertCircle, CheckCircle2, User,
  ChevronRight, Sparkles, Target, BarChart3, ArrowUpRight,
  FolderOpen, Award, BookOpen, Shield, Settings,
  Layers, Lightbulb, HelpCircle, FileSpreadsheet, FileCheck2,
  Check, Lock, ExternalLink, Download
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as ReTooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import ErrorBanner from '../ui/ErrorBanner';
import EmptyState from '../ui/EmptyState';
import StatCard from '../ui/StatCard';
import { DashboardAPI } from '../../api/dashboard';
import { ReportesAPI } from '../../api/reportes';
import { PlantillasAPI } from '../../api/plantillas';
import { PDFGenerator } from '../../utils/pdfGenerator';
import UserInsightPanel from '../users/UserInsightPanel';
import OnboardingChecklist from './OnboardingChecklist';

const DashboardModule = ({ currentUser, onOpenSearch, onNewProject, onNotify, onModuleAction }) => {
  const [stats, setStats] = useState({
    proyectos: { activos: 0, total: 0 },
    productos: { total: 0, verificados: 0 },
    aprendices: { total: 0, activos: 0 },
    investigadores: 0,
    tareas_criticas: { proximas: [], vencidas: [] },
    historial_reciente: []
  });
  const [evolution, setEvolution] = useState([]);
  const [showInsight, setShowInsight] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userImpact, setUserImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const rol = currentUser?.rol || 'investigador';
  const isAprendiz = rol === 'aprendiz';
  const isAdmin = rol === 'admin';
  const isInvestigador = !isAprendiz && !isAdmin;
  const documentationPercent = userImpact?.avance_documental?.porcentaje ?? 0;

  useEffect(() => {
    loadDashboardData();
  }, [currentUser?.id]);

  const loadDashboardData = async () => {
    setLoading(true);
    setLoadError(null);
    let hadStatsError = false;
    try {
      const [statsData, evoData] = await Promise.all([
        DashboardAPI.getStats().catch((err) => {
          console.error('Error al consultar estadísticas del dashboard:', err);
          hadStatsError = true;
          return null;
        }),
        isAprendiz ? Promise.resolve([]) : DashboardAPI.getAnalyticsEvolucion(12).catch(() => [])
      ]);

      if (statsData) {
        setStats(statsData);
      } else if (hadStatsError) {
        setLoadError('No fue posible sincronizar las estadísticas del sistema.');
      }

      if (Array.isArray(evoData)) setEvolution(evoData);

      if (currentUser?.id) {
        const impact = await DashboardAPI.getUserImpact(currentUser.id).catch(() => null);
        if (impact) setUserImpact(impact);
      }
    } catch (err) {
      console.error('Error cargando datos del dashboard:', err);
      setLoadError('No fue posible sincronizar las estadísticas del sistema.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMonthlyReport = async () => {
    try {
      onNotify?.('Generando reporte institucional del mes...', 'info');
      window.print();
    } catch (err) {
      onNotify?.('Error al generar reporte', 'error');
    }
  };

  const handleDownloadGthF074 = async () => {
    try {
      const now = new Date();
      const result = await ReportesAPI.descargarGthF074({
        año: now.getFullYear(),
        mes: now.getMonth() + 1,
      });
      onNotify?.(`Borrador descargado: ${result.filename}`, 'success');
    } catch (err) {
      onNotify?.(err.message || 'No se pudo descargar el borrador GTH-F-074', 'error');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. DASHBOARD DEL APRENDIZ (Investigación Formativa)
  // ═══════════════════════════════════════════════════════════════════════════
  const ApprenticeDashboard = () => (
    <div className="space-y-6 animate-fadeIn">
      {/* Encabezado minimalista del Aprendiz */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-medium text-emerald-800 flex items-center gap-1.5">
            <GraduationCap size={14} aria-hidden="true" /> Inicio · Aprendiz
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 leading-tight">
            Hola, {currentUser?.nombre || 'Aprendiz'}
          </h1>
          <p className="text-slate-600 text-sm leading-relaxed max-w-2xl">
            {currentUser?.programa_formacion
              ? `${currentUser.programa_formacion} · Ficha ${currentUser?.ficha || 'SENA'}`
              : 'Consulta tus proyectos, entregables y retos disponibles.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
          <Button
            variant="sena"
            size="sm"
            onClick={() => onModuleAction?.({ module: 'proyectos' })}
          >
            <FolderOpen size={16} className="mr-1.5" aria-hidden="true" /> Ver mis proyectos
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            onClick={() => onModuleAction?.({ module: 'cronograma' })}
          >
            <Calendar size={16} className="mr-1.5" aria-hidden="true" /> Mis Tareas y Entregables
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            onClick={() => onModuleAction?.({ module: 'retos' })}
          >
            <Zap size={16} className="mr-1.5" aria-hidden="true" /> Explorar Retos CGAO
          </Button>
        </div>
      </div>

      {/* Métricas Formativas del Aprendiz */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Semillero vinculado"
          value={userImpact?.semilleros_count ?? 0}
          icon={GraduationCap}
          subtitle="CGAO · Subsede Vélez"
          onClick={() => onModuleAction?.({ module: 'semilleros' })}
        />
        <StatCard
          title="Proyectos Asignados"
          value={stats.proyectos?.total || userImpact?.proyectos_count || 0}
          icon={FolderOpen}
          color="bg-indigo-600"
          subtitle="Proyectos I+D+i en equipo"
          onClick={() => onModuleAction?.({ module: 'proyectos' })}
        />
        <StatCard
          title="Avance documental"
          value={`${documentationPercent}%`}
          icon={Target}
          color="bg-teal-600"
          subtitle="Datos y documentos de tus proyectos"
          onClick={() => onModuleAction?.({ module: 'proyectos' })}
        />
      </div>

      {/* Contenido Principal Formativo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Columna Izquierda: Entregables y proyectos */}
        <div className="lg:col-span-8 space-y-8">

          {/* Tareas y Entregables Próximos */}
          <Card className="p-8 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg">Mis Compromisos & Entregables</h3>
                <p className="text-xs text-slate-600 font-bold mt-1">Actividades asignadas en tu semillero y proyecto</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs border-slate-300 text-slate-800"
                onClick={() => onModuleAction?.({ module: 'cronograma' })}
              >
                Ver Cronograma <ChevronRight size={14} className="ml-1" />
              </Button>
            </div>

            <div className="space-y-4">
              {stats.tareas_criticas?.proximas?.length > 0 ? (
                stats.tareas_criticas.proximas.map(task => (
                  <div key={task.id} className="flex items-center gap-4 p-5 bg-slate-50 rounded-2xl border border-slate-200/80 hover:bg-white hover:shadow-md transition-all group">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-emerald-700 shadow-sm border border-slate-200 group-hover:bg-emerald-700 group-hover:text-white transition-all">
                      <Calendar size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-900">{task.titulo}</p>
                      <p className="text-[10px] text-slate-600 font-bold tracking-tighter">{task.proyecto}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-emerald-800">{formatCalendarDate(task.fecha)}</p>
                      <Badge variant="emerald" className="mt-1 text-[8px]">EN CURSO</Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-300">
                  <CheckCircle2 size={36} className="text-emerald-600 mx-auto mb-2 opacity-80" />
                  <p className="text-slate-800 font-bold text-sm">¡Estás al día con tus entregables!</p>
                  <p className="text-slate-600 text-xs mt-0.5 font-medium">No tienes tareas vencidas ni pendientes urgentes.</p>
                </div>
              )}
            </div>
          </Card>

          {/* Acceso a proyectos asignados */}
          <Card className="p-8 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg">Mis proyectos de investigación</h3>
                <p className="text-xs text-slate-600 font-bold mt-1">Consulta los proyectos asociados a tu semillero</p>
              </div>
              <Button variant="sena" size="sm" className="text-xs" onClick={() => onModuleAction?.({ module: 'proyectos' })}>
                <FolderOpen size={14} className="mr-1" /> Ver proyectos
              </Button>
            </div>

            <div className="p-5 bg-indigo-50 rounded-2xl border border-indigo-200 flex items-start gap-4">
              <div className="p-2 bg-indigo-100 text-indigo-800 rounded-xl mt-0.5 font-bold">
                <FolderOpen size={18} />
              </div>
              <p className="flex-1 text-sm text-indigo-950 leading-relaxed font-medium">
                Revisa la información de tus proyectos, el equipo vinculado y los avances disponibles para tu semillero.
              </p>
            </div>
          </Card>
        </div>

        {/* Columna Derecha: Ficha Académica & Retos */}
        <div className="lg:col-span-4 space-y-8">

          {/* Ficha Académica del Aprendiz */}
          <Card className="p-6 bg-white border border-slate-200 shadow-sm">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
                  <GraduationCap size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Ficha Académica</h3>
                  <p className="text-xs text-slate-600">Aprendiz investigador</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Documento</span>
                  <span className="font-mono text-slate-900 font-semibold">{currentUser?.documento || 'No registrado'}</span>
                </div>
                <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Ficha SENA</span>
                  <Badge variant="emerald" className="font-mono">{currentUser?.ficha || 'No registrada'}</Badge>
                </div>
                <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Centro / Sede</span>
                  <span className="text-slate-900 font-medium">{currentUser?.sede || 'CGAO Vélez'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Estado</span>
                  <span className="text-emerald-700 font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Activo en semillero
                  </span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full justify-center"
                onClick={() => onModuleAction?.({ module: 'perfil' })}
              >
                <User size={14} className="mr-2" aria-hidden="true" /> Ver perfil completo
              </Button>
            </div>
          </Card>

          {/* Banco de Retos de Innovación */}
          <Card className="p-8 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <Lightbulb size={16} className="text-amber-600" /> Retos Abiertos CGAO
              </h3>
              <Badge variant="warning" className="text-[9px]">INNOVACIÓN</Badge>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-6 font-medium">
              Explora las problemáticas regionales del sector agropecuario, turístico y tecnológico para desarrollar soluciones con tu semillero.
            </p>
            <Button
              variant="outline"
              className="w-full justify-between text-xs font-bold border-amber-300 text-amber-900 hover:bg-amber-50"
              onClick={() => onModuleAction?.({ module: 'retos' })}
            >
              <span>Explorar Banco de Retos</span>
              <ArrowRight size={14} />
            </Button>
          </Card>

          {/* Repositorio documental */}
          <Card className="p-8 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <h3 className="font-semibold text-slate-900 text-sm mb-4 flex items-center gap-2">
              <FileSpreadsheet size={16} className="text-indigo-600" /> Repositorio documental
            </h3>
            <div className="space-y-3">
              <button
                onClick={() => onModuleAction?.({ module: 'repositorio' })}
                className="w-full p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-xl text-left transition-all flex items-center justify-between group"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-700">Documentos del centro</p>
                  <p className="text-[10px] text-slate-600 font-medium">Consulta evidencias y soportes institucionales registrados</p>
                </div>
                <ChevronRight size={14} className="text-slate-500 group-hover:text-indigo-700" />
              </button>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════════════════════
  // 2. DASHBOARD DEL ADMINISTRADOR (Líder SENNOVA CGAO)
  // ═══════════════════════════════════════════════════════════════════════════
  const AdminDashboard = () => (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Institucional de Administración */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="min-w-0">
          <p className="text-xs font-medium text-emerald-800 flex items-center gap-1.5 mb-1">
            <Shield size={14} aria-hidden="true" /> Inicio · Administración
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-tight">
            Panel Institucional • {currentUser?.nombre || 'Administrador'}
          </h1>
          <p className="text-slate-600 mt-1.5 text-sm leading-relaxed max-w-2xl">
            Supervisión de proyectos, convocatorias, resultados y talento del Centro de Gestión Agroempresarial del Oriente (CGAO).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onModuleAction?.({ module: 'reportes' })}
            className="bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
          >
            <FileText size={16} className="mr-1.5" aria-hidden="true" />
            <span>Reportes CGAO</span>
          </Button>
          <Button
            variant="sena"
            size="sm"
            onClick={onNewProject}
          >
            <Plus size={16} className="mr-1.5" aria-hidden="true" /> Nuevo Proyecto
          </Button>
        </div>
      </div>

      {/* KPIs Globales del Centro CGAO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Proyectos Totales Centro"
          value={stats.proyectos?.total || 0}
          icon={Briefcase}
          color="bg-emerald-600"
          trend={stats.proyectos?.trend}
          subtitle={`${stats.proyectos?.activos || 0} en ejecución activa`}
          onClick={() => onModuleAction?.({ module: 'proyectos' })}
        />
        <StatCard
          title="Productos de investigación"
          value={stats.productos?.total || 0}
          icon={Trophy}
          color="bg-indigo-600"
          trend={stats.productos?.trend}
          subtitle={`${stats.productos?.verificados || 0} verificados`}
          onClick={() => onModuleAction?.({ module: 'productos' })}
        />
        <StatCard
          title="Investigadores"
          value={stats.investigadores || 0}
          icon={Users}
          color="bg-amber-600"
          subtitle="Personal investigador del Centro"
          onClick={() => onModuleAction?.({ module: 'investigadores' })}
        />
        <StatCard
          title="Aprendices en Semilleros"
          value={stats.aprendices?.total || 0}
          icon={GraduationCap}
          color="bg-rose-600"
          subtitle={`${stats.aprendices?.activos || 0} activos`}
          onClick={() => onModuleAction?.({ module: 'aprendices' })}
        />
      </div>

      {/* Gráfico y Paneles Institucionales */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        <div className="lg:col-span-8 space-y-8">

          {/* Gráfico de Evolución Global */}
          <Card className="p-8 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg">Evolución de Producción Científica CGAO</h3>
                <p className="text-xs text-slate-600 font-bold mt-1">Histórico de proyectos y productos generados en el centro</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-600" />
                  <span className="text-[10px] font-semibold text-slate-700">Proyectos</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-indigo-600" />
                  <span className="text-[10px] font-semibold text-slate-700">Productos</span>
                </div>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <AreaChart data={evolution}>
                  <defs>
                    <linearGradient id="adminColorPrj" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="adminColorProd" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="mes_nombre" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#475569'}} />
                  <YAxis hide />
                  <ReTooltip contentStyle={{borderRadius: '16px', border: 'none', backgroundColor: '#0f172a', color: '#ffffff', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.2)'}} />
                  <Area type="monotone" dataKey="proyectos_nuevos" stroke="#059669" strokeWidth={3.5} fillOpacity={1} fill="url(#adminColorPrj)" name="Proyectos" />
                  <Area type="monotone" dataKey="productos_nuevos" stroke="#4f46e5" strokeWidth={3.5} fillOpacity={1} fill="url(#adminColorProd)" name="Productos" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Vencimientos y Entregables del Centro */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-0 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
              <div className="p-6 bg-rose-50/80 border-b border-rose-200 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 text-xs tracking-normal">Entregables Vencidos Centro</h3>
                  <p className="text-[10px] text-rose-800 font-bold mt-0.5">Requieren intervención institucional</p>
                </div>
                <Badge variant="danger">{stats?.tareas_criticas?.vencidas?.length || 0}</Badge>
              </div>
              <div className="divide-y divide-slate-100">
                {stats?.tareas_criticas?.vencidas?.length > 0 ? (
                  stats.tareas_criticas.vencidas.map(task => (
                    <div key={task.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => onModuleAction?.({ module: 'cronograma' })}>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{task.titulo}</p>
                        <p className="text-[10px] text-slate-600 font-bold">{task.proyecto}</p>
                      </div>
                      <span className="text-[10px] font-semibold text-rose-700">{formatCalendarDate(task.fecha)}</span>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    icon={CheckCircle2}
                    title="Sin entregables vencidos"
                    description="No hay entregables vencidos reportados en el centro."
                    className="py-8 border-none bg-transparent"
                  />
                )}
              </div>
            </Card>

            <Card className="p-0 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
              <div className="p-6 bg-emerald-50/80 border-b border-emerald-200 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 text-xs tracking-normal">Próximos Entregables CGAO</h3>
                  <p className="text-[10px] text-emerald-900 font-bold mt-0.5">Vencimientos en los próximos 30 días</p>
                </div>
                <Badge variant="emerald">{stats?.tareas_criticas?.proximas?.length || 0}</Badge>
              </div>
              <div className="divide-y divide-slate-100">
                {stats?.tareas_criticas?.proximas?.length > 0 ? (
                  stats.tareas_criticas.proximas.slice(0, 5).map(task => (
                    <div key={task.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => onModuleAction?.({ module: 'cronograma' })}>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{task.titulo}</p>
                        <p className="text-[10px] text-slate-600 font-bold">{task.proyecto}</p>
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-800">{formatCalendarDate(task.fecha)}</span>
                    </div>
                  ))
                ) : (
                  <p className="p-6 text-center text-xs text-slate-600 font-semibold italic">Sin compromisos programados para este periodo.</p>
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Columna Derecha: Acciones Institucionales & Auditoría en Vivo */}
        <div className="lg:col-span-4 space-y-8">

          {/* Accesos de Control de Centro */}
          <Card className="p-6 bg-white border border-slate-200 shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
                  <Shield size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Acciones Institucionales</h3>
                  <p className="text-xs text-slate-600">Herramientas de gestión del centro</p>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start text-slate-700 border-slate-200 hover:bg-slate-50"
                  onClick={() => onModuleAction?.({ module: 'cvlac-admin' })}
                >
                  <FileText size={16} className="mr-2.5 text-emerald-700" aria-hidden="true" /> Control y Monitoreo CvLAC
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start text-slate-700 border-slate-200 hover:bg-slate-50"
                  onClick={() => onModuleAction?.({ module: 'auditoria' })}
                >
                  <Activity size={16} className="mr-2.5 text-indigo-700" aria-hidden="true" /> Registro de Auditoría en Vivo
                </Button>
                <Button
                  variant="outline"
                  title="Consolidado de reportes (SIGP · GTH-F-074)"
                  className="w-full justify-start text-slate-700 border-slate-200 hover:bg-slate-50"
                  onClick={() => onModuleAction?.({ module: 'reportes' })}
                >
                  <FileSpreadsheet size={16} className="mr-2.5 text-amber-700" aria-hidden="true" />
                  <span className="flex flex-col items-start text-left leading-tight">
                    <span>Consolidado de reportes</span>
                    <span className="text-[11px] font-normal text-slate-500">SIGP · GTH-F-074</span>
                  </span>
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start text-slate-700 border-slate-200 hover:bg-slate-50"
                  onClick={() => onModuleAction?.({ module: 'configuracion' })}
                >
                  <Settings size={16} className="mr-2.5 text-slate-600" aria-hidden="true" /> Configuración del Sistema
                </Button>
              </div>
            </div>
          </Card>

          {/* Registro de Auditoría en Vivo */}
          <Card className="p-0 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Actividad Reciente del Sistema</h3>
                <p className="text-[10px] text-slate-600 font-bold mt-0.5">Auditoría en tiempo real</p>
              </div>
              <Activity size={18} className="text-emerald-600" />
            </div>
            <div className="divide-y divide-slate-100">
              {stats.historial_reciente?.slice(0, 6).map(item => (
                <div key={item.id} className="p-4 flex gap-3 hover:bg-slate-50 transition-colors">
                  <div className="w-2 h-2 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 leading-snug">
                      <span className="font-semibold text-slate-900">{item.usuario}</span>: {item.descripcion}
                    </p>
                    <p className="text-[10px] text-slate-600 font-bold mt-1">
                      {new Date(item.fecha).toLocaleString('es-CO')}
                    </p>
                  </div>
                </div>
              ))}
              {(!stats.historial_reciente || stats.historial_reciente.length === 0) && (
                <EmptyState
                  icon={Activity}
                  title="Sin actividad reciente"
                  description="No hay registros de actividad recientes en el centro."
                  className="py-8 border-none bg-transparent"
                />
              )}
            </div>
          </Card>

        </div>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. DASHBOARD DEL INVESTIGADOR / INSTRUCTOR
  // ═══════════════════════════════════════════════════════════════════════════
  const ResearcherDashboard = () => (
    <div className="space-y-8 animate-fadeIn">
      {/* Header del Investigador */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Inicio · Investigador</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Hola, {(currentUser?.nombre || '').split(' ')[0]}
          </h1>
          <p className="text-slate-600 mt-1.5 text-sm">
            Tienes <span className="font-semibold text-slate-900">{stats?.tareas_criticas?.proximas?.length || 0} entregables</span> próximos en tus proyectos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={handleDownloadGthF074}
            title="Descarga un borrador editable (.docx) de tu informe mensual (referencia GTH-F-074)"
            className="bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
          >
            <Download size={16} className="mr-2" aria-hidden="true" />
            <span>Borrador GTH-F-074 (.docx)</span>
          </Button>
          <Button
            variant="outline"
            onClick={handleGenerateMonthlyReport}
            title="Abre la vista de impresión del resumen"
            className="bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
          >
            <FileText size={16} className="mr-2" aria-hidden="true" />
            <span>Imprimir resumen</span>
          </Button>
          <Button
            variant="sena"
            onClick={onNewProject}
          >
            <Plus size={16} className="mr-1.5" aria-hidden="true" /> Nuevo proyecto
          </Button>
        </div>
      </div>

      {/* Próximos pasos / Recomendaciones */}
      {userImpact && (
        <Card className="p-6 border border-slate-200 bg-white shadow-sm rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Próximos pasos</h3>
              <p className="text-xs text-slate-600">Sugerencias para mantener tus proyectos al día.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="self-start sm:self-auto"
              onClick={() => onModuleAction?.({ module: 'proyectos' })}
            >
              Ver mis proyectos
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(userImpact.cumplimiento < 90 || stats.tareas_criticas?.vencidas?.length > 0) && (
              <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl flex gap-3 items-start">
                <div className="p-2 bg-white text-rose-700 rounded-lg border border-rose-200"><AlertCircle size={16} aria-hidden="true" /></div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Tareas pendientes</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Tienes {stats.tareas_criticas?.vencidas?.length || 0} tareas vencidas o por cerrar en tu cronograma.
                  </p>
                </div>
              </div>
            )}

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex gap-3 items-start">
              <div className="p-2 bg-white text-emerald-700 rounded-lg border border-slate-200"><Target size={16} aria-hidden="true" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Convocatorias abiertas</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Revisa los llamados disponibles para postular nuevos proyectos con tus semilleros.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex gap-3 items-start">
              <div className="p-2 bg-white text-indigo-700 rounded-lg border border-slate-200"><Users size={16} aria-hidden="true" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Seguimiento a semilleros</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Consulta los proyectos, entregables y resultados de tus aprendices.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex gap-3 items-start">
              <div className="p-2 bg-white text-amber-800 rounded-lg border border-slate-200"><BookOpen size={16} aria-hidden="true" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Resultados y productos</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Registra artículos, ponencias, software o prototipos de tus proyectos.
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Mis Proyectos I+D+i"
          value={stats.proyectos?.activos || stats.proyectos?.total || 0}
          icon={Briefcase}
          color="bg-indigo-600"
          trend={stats.proyectos?.trend}
          onClick={() => onModuleAction?.({ module: 'proyectos' })}
        />
        <StatCard
          title="Mis productos de investigación"
          value={stats.productos?.total || 0}
          icon={Trophy}
          color="bg-emerald-600"
          trend={stats.productos?.trend}
          onClick={() => onModuleAction?.({ module: 'productos' })}
        />
        <StatCard
          title="Avance documental"
          value={`${documentationPercent}%`}
          icon={Target}
          color="bg-amber-600"
          subtitle="Datos y documentos de tus proyectos"
          onClick={() => onModuleAction?.({ module: 'proyectos' })}
        />
        <StatCard
          title="Aprendices Tutelados"
          value={stats.aprendices?.total || userImpact?.aprendices_count || 0}
          icon={GraduationCap}
          color="bg-rose-600"
          subtitle="En mis semilleros"
          onClick={() => onModuleAction?.({ module: 'aprendices' })}
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">

          <Card className="p-8 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg">Evolución de Producción Científica</h3>
                <p className="text-xs text-slate-600 font-bold mt-1">Tendencia en los últimos 12 meses</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-600" />
                  <span className="text-[10px] font-semibold text-slate-700">Proyectos</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-indigo-600" />
                  <span className="text-[10px] font-semibold text-slate-700">Productos</span>
                </div>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <AreaChart data={evolution}>
                  <defs>
                    <linearGradient id="colorPrj" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="mes_nombre" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#475569'}} />
                  <YAxis hide />
                  <ReTooltip contentStyle={{borderRadius: '16px', border: 'none', backgroundColor: '#0f172a', color: '#ffffff', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.2)'}} />
                  <Area type="monotone" dataKey="proyectos_nuevos" stroke="#059669" strokeWidth={3.5} fillOpacity={1} fill="url(#colorPrj)" name="Proyectos" />
                  <Area type="monotone" dataKey="productos_nuevos" stroke="#4f46e5" strokeWidth={3.5} fillOpacity={1} fill="url(#colorProd)" name="Productos" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-0 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
              <div className="p-6 bg-rose-50/80 border-b border-rose-200 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 text-xs tracking-normal">Tareas Vencidas</h3>
                <Badge variant="danger">{stats?.tareas_criticas?.vencidas?.length || 0}</Badge>
              </div>
              <div className="divide-y divide-slate-100">
                {stats?.tareas_criticas?.vencidas?.map(task => (
                  <div key={task.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => onModuleAction?.({ module: 'cronograma' })}>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{task.titulo}</p>
                      <p className="text-[10px] text-slate-600 font-bold">{task.proyecto}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-rose-700">{formatCalendarDate(task.fecha)}</span>
                  </div>
                ))}
                {(!stats?.tareas_criticas?.vencidas || stats.tareas_criticas.vencidas.length === 0) && (
                  <p className="p-6 text-center text-xs text-slate-600 font-semibold italic">No tienes tareas vencidas pendientes.</p>
                )}
              </div>
            </Card>

            <Card className="p-0 border border-slate-200/80 shadow-sm overflow-hidden bg-white">
              <div className="p-6 bg-indigo-50/80 border-b border-indigo-200 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 text-xs tracking-normal">Actividad de Mis Proyectos</h3>
                <Activity size={16} className="text-indigo-600" />
              </div>
              <div className="divide-y divide-slate-100">
                {stats.historial_reciente?.slice(0, 4).map(item => (
                  <div key={item.id} className="p-4 flex gap-3 hover:bg-slate-50 transition-colors">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold text-slate-800 leading-snug"><span className="text-indigo-700 font-semibold">{item.usuario}</span> {item.descripcion}</p>
                      <p className="text-[10px] text-slate-600 font-bold mt-0.5">{new Date(item.fecha).toLocaleTimeString('es-CO')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Columna Derecha: Resumen de tu actividad & Próximos Vencimientos */}
        <div className="lg:col-span-4 space-y-6">
          <Card
            className="p-6 border border-slate-200 shadow-sm bg-white cursor-pointer hover:border-emerald-300 transition-colors"
            onClick={() => { setSelectedUser(currentUser); setShowInsight(true); }}
          >
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Resumen de tu actividad</h3>
                <p className="text-xs text-slate-600 mt-0.5">Registros vinculados a tu cuenta.</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Avance documental</span>
                  <span className="font-medium text-slate-900 tabular-nums">{documentationPercent}%</span>
                </div>
                <div
                  className="h-1.5 bg-slate-100 rounded-full overflow-hidden"
                  role="progressbar"
                  aria-label="Avance documental"
                  aria-valuenow={documentationPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${documentationPercent}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-lg font-semibold text-slate-900 tabular-nums">{userImpact?.proyectos_count || 0}</p>
                  <p className="text-xs text-slate-600">Proyectos</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-lg font-semibold text-slate-900 tabular-nums">{userImpact?.productos_count || 0}</p>
                  <p className="text-xs text-slate-600">Resultados</p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-lg font-semibold text-slate-900 tabular-nums">{userImpact?.semilleros_count || 0}</p>
                  <p className="text-xs text-slate-600">Semilleros</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full">
                Ver perfil completo <ArrowUpRight size={14} className="ml-1.5" aria-hidden="true" />
              </Button>
            </div>
          </Card>

          <Card className="p-8 border border-slate-200/80 shadow-sm bg-white overflow-hidden">
            <h3 className="font-semibold text-slate-900 text-sm mb-6">Próximos Vencimientos</h3>
            <div className="space-y-6">
              {stats.tareas_criticas?.proximas?.slice(0, 4).map(task => (
                <div key={task.id} className="flex gap-4 relative">
                  <div className="w-px h-full bg-slate-200 absolute left-2 top-8" />
                  <div className="w-4 h-4 rounded-full bg-indigo-600 shrink-0 z-10" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 leading-tight">{task.titulo}</p>
                    <p className="text-[10px] text-indigo-700 font-bold mt-1">{formatCalendarDate(task.fecha)}</p>
                  </div>
                </div>
              ))}
              {(!stats.tareas_criticas?.proximas || stats.tareas_criticas.proximas.length === 0) && (
                <EmptyState
                  icon={Calendar}
                  title="Sin vencimientos próximos"
                  description="No hay entregables programados para los próximos días."
                  className="py-6 border-none bg-transparent"
                />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 pb-20 animate-fadeIn">
      {loadError && (
        <ErrorBanner
          title="Sincronización del Panel"
          message={loadError}
          onRetry={loadDashboardData}
          retryText="Reintentar carga"
          className="mb-4"
        />
      )}
      <OnboardingChecklist currentUser={currentUser} onModuleAction={onModuleAction} />
      {isAprendiz ? <ApprenticeDashboard /> : isAdmin ? <AdminDashboard /> : <ResearcherDashboard />}

      <UserInsightPanel
        user={selectedUser}
        isOpen={showInsight}
        onClose={() => setShowInsight(false)}
        onNotify={onNotify}
      />
    </div>
  );
};

export default DashboardModule;

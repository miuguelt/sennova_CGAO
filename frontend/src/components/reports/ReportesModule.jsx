import React, { useState, useEffect } from 'react';
import {
  FileText, Loader2, BarChart3, FolderOpen, Layers, Award,
  GraduationCap, AlertCircle, PieChart as PieIcon,
  TrendingUp, Activity, FileSpreadsheet,
  CloudDownload, ShieldCheck, Zap, Users, ChevronRight, RefreshCw,
  Search, Calendar, Filter, ArrowUpRight, CheckCircle2,
  Table as TableIcon, Download, Info, Globe, Printer,
  ArrowDownRight, Target, BarChart, Briefcase, Trophy
} from 'lucide-react';
import {
  BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, AreaChart, Area,
  LineChart, Line, Legend
} from 'recharts';
import { ReportesAPI } from '../../api/reportes';
import { DashboardAPI } from '../../api/dashboard';
import { ProyectosAPI } from '../../api/proyectos';
import { UsuariosAPI } from '../../api/usuarios';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Select from '../ui/Select';
import ErrorBanner from '../ui/ErrorBanner';

const MONTH_OPTIONS = [
  { value: '1', label: 'Enero' },
  { value: '2', label: 'Febrero' },
  { value: '3', label: 'Marzo' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Mayo' },
  { value: '6', label: 'Junio' },
  { value: '7', label: 'Julio' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];

// ─── Constants ─────────────────────────────────────────────────────────────
const CATALOG = [
  {
    id: 'proyectos',
    title: 'Consolidado Proyectos',
    desc: 'Métricas integrales de ejecución, equipo de investigación y presupuesto ejecutado.',
    icon: FolderOpen,
    color: 'text-emerald-600',
    bg: 'bg-emerald-100',
    impact: 'Estratégico'
  },
  {
    id: 'grupos',
    title: 'Ranking de Grupos',
    desc: 'Clasificación Minciencias, impacto institucional y red de colaboración científica.',
    icon: Layers,
    color: 'text-blue-600',
    bg: 'bg-blue-100',
    impact: 'Institucional'
  },
  {
    id: 'productos',
    title: 'Producción Científica',
    desc: 'Inventario de activos de conocimiento, productos verificados y propiedad intelectual.',
    icon: Award,
    color: 'text-amber-600',
    bg: 'bg-amber-100',
    impact: 'Propiedad Intelectual'
  },
  {
    id: 'semilleros',
    title: 'Impacto Semilleros',
    desc: 'Población de aprendices, planes de formación y semilleristas en formación técnica.',
    icon: GraduationCap,
    color: 'text-indigo-600',
    bg: 'bg-indigo-100',
    impact: 'Formación'
  },
  {
    id: 'talento',
    title: 'Talento Humano CTeI',
    desc: 'Directorio consolidado de investigadores, nivel académico y estado.',
    icon: Users,
    color: 'text-purple-600',
    bg: 'bg-purple-100',
    impact: 'Talento Humano'
  },
  {
    id: 'indicadoresMinciencias',
    title: 'Indicadores de clasificación',
    desc: 'Matriz por investigador con productos registrados, categorías, verificación y datos de perfil pendientes.',
    icon: FileSpreadsheet,
    color: 'text-emerald-700',
    bg: 'bg-emerald-100',
    impact: 'Seguimiento',
    excelOnly: true,
  },
];

const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

// ─── Components ─────────────────────────────────────────────────────────────

const MetricCard = ({ label, value, trend, icon: Icon, colorCls }) => (
  <Card className="p-5 border border-slate-200 shadow-sm bg-white">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-600 mb-1">{label}</p>
        <h3 className="text-2xl font-semibold text-slate-900 tracking-tight tabular-nums">{value}</h3>
        {trend && (
          <div className={`flex items-center mt-1.5 text-xs font-medium ${trend > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {trend > 0 ? <ArrowUpRight size={12} className="mr-1" aria-hidden="true" /> : <ArrowDownRight size={12} className="mr-1" aria-hidden="true" />}
            <span>{Math.abs(trend)}% vs mes anterior</span>
          </div>
        )}
      </div>
      <div className={`p-2.5 rounded-xl bg-slate-50 border border-slate-200 shrink-0 ${colorCls}`}>
        <Icon size={20} aria-hidden="true" />
      </div>
    </div>
  </Card>
);

// ─── Main Module ────────────────────────────────────────────────────────────

const ReportesModule = ({ currentUser, onNotify, onNavigate }) => {
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' or 'catalog'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [año, setAño] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [formato, setFormato] = useState('excel');
  const [projectsData, setProjectsData] = useState([]);
  const [isSigned, setIsSigned] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signatureHash, setSignatureHash] = useState('');
  const [signatureMeta, setSignatureMeta] = useState(null);
  const [recentSeals, setRecentSeals] = useState([]);
  const isAdmin = currentUser?.rol === 'admin';

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, a, p, u, sellos] = await Promise.all([
        ReportesAPI.getEstadisticasResumen(),
        DashboardAPI.getAnalyticsEvolucion(12),
        ProyectosAPI.list(),
        isAdmin ? UsuariosAPI.list().catch(() => []) : Promise.resolve([]),
        ReportesAPI.listarSellosRecientes(5).catch(() => []),
      ]);
      setStats(s);
      setAnalytics(a);
      setProjectsData(p || []);
      setUsers(Array.isArray(u) ? u : []);
      setRecentSeals(Array.isArray(sellos) ? sellos : []);
    } catch (err) {
      console.error('Error cargando analíticas:', err);
      setError('No fue posible cargar las analíticas consolidadas del centro.');
    }
    setLoading(false);
  };

  const descargarReporte = async (tipo, params = {}) => {
    setLoading(true);
    try {
      let result;
      switch (tipo) {
        case 'gthF074':    result = await ReportesAPI.descargarGthF074({ año: params.año || año, mes: params.mes || mes, userId: params.userId || null }); break;
        case 'indicadoresMinciencias': result = await ReportesAPI.descargarIndicadoresMinciencias(params.año || null); break;
        case 'proyectos':  result = await ReportesAPI.descargarConsolidadoProyectos(params.año || null, formato); break;
        case 'grupos':     result = await ReportesAPI.descargarConsolidadoGrupos(formato); break;
        case 'productos':  result = await ReportesAPI.descargarConsolidadoProductos(params.año || null, params.verificados || false, formato); break;
        case 'semilleros': result = await ReportesAPI.descargarConsolidadoSemilleros(formato); break;
        case 'talento':    result = await ReportesAPI.descargarConsolidadoTalento(formato); break;
        default: throw new Error('Tipología de reporte no identificada.');
      }
      onNotify?.(`Generación exitosa: El reporte "${result.filename}" está listo.`, 'success');
    } catch (err) {
      onNotify?.('Error en generación: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    setSigning(true);
    try {
      const sello = await ReportesAPI.registrarSello({
        tipo_reporte: activeTab === 'catalog' ? 'Consolidados institucionales' : 'Reporte ejecutivo de analítica',
        detalle: `Vigencia ${año}`,
      });
      setSignatureHash(sello.code);
      setSignatureMeta(sello);
      setIsSigned(true);
      setRecentSeals((prev) => [sello, ...prev].slice(0, 5));
      onNotify?.(`Sello registrado en auditoría: ${sello.code}`, 'success');
    } catch (err) {
      onNotify?.('No se pudo registrar el sello: ' + err.message, 'error');
    } finally {
      setSigning(false);
    }
  };

  const handlePrint = () => window.print();

  if (loading && !stats) return (
    <div className="p-20 text-center animate-pulse">
      <Loader2 size={48} className="animate-spin mx-auto text-emerald-600 mb-6" />
      <p className="text-lg font-semibold text-slate-900 tracking-tight text-center">Consolidando Inteligencia SENNOVA...</p>
    </div>
  );

  // Data helpers for charts
  const proyectosPorEstado = [
    { name: 'Aprobado', value: projectsData.filter(p => p.estado === 'Aprobado').length },
    { name: 'En ejecución', value: projectsData.filter(p => p.estado === 'En ejecución').length },
    { name: 'Finalizado', value: projectsData.filter(p => p.estado === 'Finalizado').length },
    { name: 'Enviado', value: projectsData.filter(p => p.estado === 'Enviado').length },
    { name: 'Rechazado', value: projectsData.filter(p => p.estado === 'Rechazado').length },
  ].filter(d => d.value > 0);

  const presupuestoPorTipo = projectsData.reduce((acc, p) => {
    const tipo = p.tipologia || 'Otro';
    acc[tipo] = (acc[tipo] || 0) + (p.presupuesto_total || 0);
    return acc;
  }, {});

  const presupuestoChartData = Object.entries(presupuestoPorTipo).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-8 animate-fadeIn pb-24">

      {/* ── Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm no-print">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
            <BarChart3 size={24} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Reportes y analítica</h1>
            <p className="text-sm text-slate-600">Consolidación de indicadores, reportes Excel/CSV y borrador GTH-F-074</p>
            {recentSeals.length > 0 && (
              <p className="text-xs text-emerald-700 mt-1 flex items-center gap-1.5">
                <ShieldCheck size={13} aria-hidden="true" />
                <span className="tabular-nums">Último sello: {recentSeals[0].code}</span>
                {recentSeals[0].firmado_por && <span className="text-slate-500">· {recentSeals[0].firmado_por}</span>}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${activeTab === 'analytics' ? 'bg-white text-emerald-800 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <PieIcon size={14} className="inline mr-1.5" aria-hidden="true" /> Analítica
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${activeTab === 'catalog' ? 'bg-white text-emerald-800 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <FileSpreadsheet size={14} className="inline mr-1.5" aria-hidden="true" /> Consolidados
            </button>
          </div>
          <Button variant="outline" onClick={handlePrint} className="bg-white border-slate-200 text-slate-700" title="Imprimir reporte">
            <Printer size={16} aria-hidden="true" />
          </Button>
          <Button variant="sena" onClick={handleSign} title="Registrar sello de revisión en el historial de auditoría" disabled={isSigned || signing}>
            {signing ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Zap size={16} aria-hidden="true" />}
            {isSigned ? 'Sello registrado' : 'Registrar sello'}
          </Button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          title="Error al sincronizar analíticas"
          message={error}
          onRetry={loadData}
          retryText="Reintentar carga"
          className="no-print mb-4"
        />
      )}

      {/* ── Print-only Header ── */}
      <div className="hidden print:block mb-10 border-b-4 border-emerald-600 pb-6">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900 uppercase">Reporte Ejecutivo de Gestión Científica</h1>
            <p className="text-emerald-600 font-semibold tracking-wide mt-1">SISTEMA SENNOVA - CENTRO CGAO</p>
          </div>
          <div className="text-right flex flex-col items-end gap-2">
            <div>
              <p className="text-xs font-bold text-slate-500">FECHA DE GENERACIÓN</p>
              <p className="text-lg font-semibold text-slate-900">{new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            {isSigned && (
              <div className="bg-emerald-50 border-2 border-emerald-500 p-2 rounded-lg flex items-center gap-2">
                <ShieldCheck size={24} className="text-emerald-600" />
                <div className="text-left">
                  <p className="text-[8px] font-semibold text-emerald-700 uppercase leading-none">Sello registrado en auditoría</p>
                  <p className="text-[10px] font-semibold text-slate-900 tabular-nums">{signatureHash}</p>
                  {signatureMeta?.firmado_por && (
                    <p className="text-[8px] text-slate-600">{signatureMeta.firmado_por}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {activeTab === 'analytics' ? (
        <div className="space-y-8 animate-fadeIn">
          {/* Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard label="Proyectos Totales" value={projectsData.length} trend={stats?.proyectos?.trend} icon={Briefcase} colorCls="text-emerald-600" />
            <MetricCard label="Productos Registrados" value={stats?.totales?.productos || 0} trend={stats?.productos?.trend} icon={Trophy} colorCls="text-indigo-600" />
            <MetricCard label="Presupuesto Ejecutado" value={`$${(projectsData.reduce((a,b) => a + (b.presupuesto_total || 0), 0) / 1e6).toFixed(1)}M`} trend={stats?.proyectos?.presupuesto_trend} icon={Zap} colorCls="text-amber-600" />
            <MetricCard label="Talento Humano" value={stats?.totales?.investigadores || 0} icon={Users} colorCls="text-rose-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
             <Card className="p-8 border border-slate-200 shadow-sm bg-white">
              <h3 className="font-semibold text-slate-900 text-lg mb-8">Estado de la Cartera</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={proyectosPorEstado} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={5} dataKey="value">
                      {proyectosPorEstado.map((e, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-8 border border-slate-200 shadow-sm bg-white">
              <h3 className="font-semibold text-slate-900 text-lg mb-8">Inversión por Tipología</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart data={presupuestoChartData} layout="vertical">
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} tick={{fontSize: 10, fontWeight: 'bold', fill: '#334155'}} />
                    <Tooltip cursor={{fill: 'transparent'}} formatter={formatCurrency} />
                    <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={40}>
                      {presupuestoChartData.map((e, i) => <Cell key={i} fill={COLORS[(i+2)%COLORS.length]} />)}
                    </Bar>
                  </ReBarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Top Projects Table */}
          <Card className="p-0 border border-slate-200 shadow-sm overflow-hidden bg-white">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-lg">Proyectos de Mayor Impacto</h3>
              <Badge variant="emerald" className="font-semibold text-[10px]">TOP 5 SIGP</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/80 border-b border-slate-200">
                  <tr>
                    <th className="px-8 py-4 text-[10px] font-semibold text-slate-700 uppercase tracking-wide">Proyecto</th>
                    <th className="px-8 py-4 text-[10px] font-semibold text-slate-700 uppercase tracking-wide">Productos</th>
                    <th className="px-8 py-4 text-[10px] font-semibold text-slate-700 uppercase tracking-wide text-right">Inversión</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projectsData.sort((a,b) => (b.presupuesto_total || 0) - (a.presupuesto_total || 0)).slice(0, 5).map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-8 py-5">
                        <p className="text-sm font-semibold text-slate-900">{p.nombre_corto || p.nombre}</p>
                        <p className="text-[10px] text-slate-600 font-bold uppercase mt-1">{p.codigo_sgps}</p>
                      </td>
                      <td className="px-8 py-5">
                        <Badge variant="indigo" className="font-semibold">{p.total_productos || 0}</Badge>
                      </td>
                      <td className="px-8 py-5 text-right font-semibold text-slate-900 tabular-nums">
                        ${(p.presupuesto_total || 0).toLocaleString('es-CO')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Catalog */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 border border-emerald-200 bg-white shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <FileText size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-base">Informe mensual de actividades (.docx)</h4>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Borrador editable con tus proyectos, entregables del periodo y productos. Confirma la versión vigente de <span className="font-medium text-slate-800">GTH-F-074</span> con Talento Humano antes de radicar.
                    </p>
                  </div>
                </div>
                <Badge variant="emerald" className="shrink-0 self-start">GTH-F-074</Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="gth-month">Mes</label>
                  <Select
                    id="gth-month"
                    options={MONTH_OPTIONS}
                    value={String(mes)}
                    onChange={(e) => setMes(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="gth-year">Año</label>
                  <Select
                    id="gth-year"
                    options={[0, 1, 2].map((offset) => {
                      const yr = new Date().getFullYear() - offset;
                      return { value: String(yr), label: String(yr) };
                    })}
                    value={String(año)}
                    onChange={(e) => setAño(Number(e.target.value))}
                  />
                </div>
                {isAdmin && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="gth-user">Usuario</label>
                    <Select
                      id="gth-user"
                      options={[
                        { value: '', label: 'Mi usuario actual' },
                        ...users.map((u) => ({ value: String(u.id), label: u.nombre || u.email })),
                      ]}
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                    />
                  </div>
                )}
              </div>
              <div className="mt-4 flex justify-end">
                <Button
                  variant="sena"
                  onClick={() => descargarReporte('gthF074', { año, mes, userId: selectedUserId || null })}
                  disabled={loading}
                >
                  <CloudDownload size={15} className="mr-2" aria-hidden="true" />
                  Descargar borrador (.docx)
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {CATALOG.map(rep => (
                <Card key={rep.id} className="hover:border-emerald-300 transition-colors border border-slate-200 shadow-sm p-5 bg-white">
                  <div className="flex flex-col h-full">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-xl ${rep.bg} ${rep.color}`}>
                        <rep.icon size={20} aria-hidden="true" />
                      </div>
                      <Badge variant="default" className="text-[11px] font-medium">{rep.impact}</Badge>
                    </div>
                    <h4 className="font-semibold text-slate-900 text-base mb-1.5">{rep.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed mb-5 flex-1">{rep.desc}</p>
                    <div className="flex gap-2">
                      {!rep.excelOnly && (
                        <Select
                          className="flex-1 text-xs"
                          options={[{ value: 'excel', label: 'Excel' }, { value: 'csv', label: 'CSV' }]}
                          value={formato}
                          onChange={(e) => setFormato(e.target.value)}
                        />
                      )}
                      <Button variant="outline" className="flex-1" onClick={() => descargarReporte(rep.id, { año })} disabled={loading}>
                        <CloudDownload size={14} className="mr-1.5" aria-hidden="true" /> Generar
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Sidebar Insights */}
          <div className="space-y-6">
            <Card className="p-6 border border-slate-200 bg-white shadow-sm">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-emerald-700 mb-0.5">Estado de calidad</p>
                    <h4 className="text-base font-semibold text-slate-900">Verificación de producción</h4>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <PieIcon size={20} aria-hidden="true" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-baseline text-xs">
                    <span className="text-slate-600">Productos verificados</span>
                    <span className="text-base font-semibold tabular-nums text-emerald-800">{stats?.productos_verificacion?.tasa_verificacion || 0}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${stats?.productos_verificacion?.tasa_verificacion || 0}%` }} />
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5">
                  <Info size={16} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Los consolidados en Excel y CSV organizan los datos registrados en la plataforma para seguimiento y auditoría interna.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export const formatCurrency = (value) => `$${value.toLocaleString('es-CO')}`;

export default ReportesModule;

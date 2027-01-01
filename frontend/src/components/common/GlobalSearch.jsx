import React, { useState, useEffect, useRef } from 'react';
import {
  Search, X, Folder, FolderPlus, User, UserPlus, Users, FileText, FilePlus,
  Award, Calendar, Command, ArrowRight, Loader2, AlertCircle, LayoutGrid,
} from 'lucide-react';
import { DashboardAPI } from '../../api/dashboard';
import { useModalStack } from '../../hooks/useModalStack';
import { canUseGlobalSearch, canUseQuickAction } from '../../lib/roleAccess';

const TYPE_ICONS = {
  proyecto:     <Folder   size={18} className="text-blue-600" />,
  investigador: <User     size={18} className="text-emerald-700" />,
  grupo:        <Users    size={18} className="text-indigo-600" />,
  producto:     <FileText size={18} className="text-amber-700" />,
};

const QUICK_ACTIONS = [
  { id: 'my-projects', label: 'Ver mis proyectos', desc: 'Consultar proyectos y avances', Icon: Folder, module: 'proyectos' },
  { id: 'my-schedule', label: 'Ver mi cronograma', desc: 'Entregables y fechas próximas', Icon: Calendar, module: 'cronograma' },
  { id: 'open-challenges', label: 'Explorar retos', desc: 'Retos abiertos para semilleros', Icon: LayoutGrid, module: 'retos' },
  { id: 'new-project', label: 'Crear nuevo proyecto', desc: 'Abrir formulación paso a paso', Icon: FolderPlus, module: 'proyectos', form: 'create' },
  { id: 'new-product', label: 'Registrar resultado', desc: 'Artículos, software o prototipos', Icon: Award, module: 'productos', form: 'create' },
  { id: 'new-user', label: 'Invitar investigador', desc: 'Agregar integrante al grupo', Icon: UserPlus, module: 'investigadores', form: 'create' },
  { id: 'new-call', label: 'Crear convocatoria', desc: 'Abrir nueva línea de postulación', Icon: Calendar, module: 'convocatorias', form: 'create' },
  { id: 'upload-doc', label: 'Subir documento', desc: 'Actas, contratos o guías', Icon: FilePlus, module: 'documentos', form: 'upload' },
  { id: 'sync-cvlac', label: 'Actualizar perfil investigador', desc: 'Sincronizar CvLAC', Icon: LayoutGrid, module: 'perfil', form: 'cvlac' },
];

/**
 * GlobalSearch — Paleta unificada de búsqueda y acciones rápidas (⌘K / Ctrl+J).
 * Reemplaza QuickActionHub para ofrecer un solo punto de entrada coherente por rol.
 */
const GlobalSearch = ({ isOpen, onClose, onNavigate, currentUser, onAction }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const canSearch = canUseGlobalSearch(currentUser?.rol);

  const { zIndex, isTop } = useModalStack({
    isOpen,
    onClose,
    closeOnEsc: true,
    customId: 'global-search-dialog',
  });

  const normalizedQuery = query.trim().toLowerCase();
  const visibleActions = onAction
    ? QUICK_ACTIONS.filter((action) => {
        if (!canUseQuickAction(currentUser?.rol, action.id)) return false;
        if (!normalizedQuery) return true;
        return action.label.toLowerCase().includes(normalizedQuery)
          || action.desc.toLowerCase().includes(normalizedQuery);
      })
    : [];

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeydown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % Math.max(results.length, 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + Math.max(results.length, 1)) % Math.max(results.length, 1));
      }
      if (e.key === 'Enter' && results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    };
    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [isOpen, results, selectedIndex]);

  useEffect(() => {
    if (!canSearch || query.length < 2) {
      setResults([]);
      return;
    }
    setError(null);
    const id = setTimeout(performSearch, 300);
    return () => clearTimeout(id);
  }, [query, canSearch]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [selectedIndex, results]);

  const performSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await DashboardAPI.globalSearch(query);
      setResults(data.results || []);
      setSelectedIndex(0);
    } catch (err) {
      console.error('Error searching:', err);
      setResults([]);
      setError('No se pudo conectar con el servidor de búsqueda.');
    }
    setLoading(false);
  };

  const handleSelect = (result) => {
    onClose();
    onNavigate?.(result);
  };

  const handleActionSelect = (action) => {
    onClose();
    onAction?.({ id: action.id, label: action.label, module: action.module, form: action.form });
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-start justify-center pt-0 sm:pt-[12vh] px-0 sm:px-4"
      style={{ zIndex }}
      role="dialog"
      aria-modal="true"
      aria-label="Búsqueda global"
    >
      <div
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-200 animate-fadeIn ${
          isTop ? 'opacity-100' : 'opacity-80'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="w-full h-full sm:h-auto sm:max-w-xl bg-white sm:rounded-2xl shadow-2xl overflow-hidden animate-scaleIn border-0 sm:border sm:border-slate-200 relative z-10 flex flex-col max-h-screen sm:max-h-[80vh]">
        <div className="relative flex items-center border-b border-slate-200 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="sm:hidden ml-4 p-2 text-slate-600 hover:text-slate-900"
            aria-label="Cerrar búsqueda"
          >
            <X size={20} />
          </button>

          <Search
            className="absolute left-14 sm:left-5 text-slate-500 pointer-events-none"
            size={18}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            placeholder={canSearch ? 'Buscar o crear… proyectos, personas, acciones' : 'Filtrar accesos rápidos…'}
            className="w-full pl-24 sm:pl-12 pr-14 py-4 text-sm sm:text-base text-slate-900 font-medium placeholder:text-slate-500 focus-visible:outline-none bg-transparent"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="absolute right-4 flex items-center gap-2">
            {loading ? (
              <Loader2 size={18} className="animate-spin text-emerald-700" aria-label="Buscando..." />
            ) : query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="p-1 text-slate-600 hover:text-slate-900 rounded"
              >
                <X size={16} />
              </button>
            ) : (
              <kbd className="hidden sm:flex items-center px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-medium border border-slate-200" aria-hidden="true">
                Esc
              </kbd>
            )}
          </div>
        </div>

        <div
          id="search-results"
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="flex-grow sm:max-h-[55vh] overflow-y-auto pb-safe"
        >
          {results.length > 0 && (
            <div className="p-2" ref={listRef}>
              <p className="px-3 py-1.5 text-xs font-medium text-slate-500">
                {results.length} resultado{results.length !== 1 ? 's' : ''}
              </p>
              {results.map((result, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-index={index}
                    onClick={() => handleSelect(result)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-left ${
                      isSelected ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className={`p-2 rounded-lg flex-shrink-0 ${isSelected ? 'bg-white' : 'bg-slate-100'}`}>
                      {TYPE_ICONS[result.type] ?? <Search size={18} className="text-slate-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-slate-900 break-words">{result.title}</p>
                      <p className="text-xs text-slate-600">{result.subtitle}</p>
                    </div>
                    <ArrowRight size={15} className={isSelected ? 'text-emerald-700' : 'text-slate-400'} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}

          {error && (
            <div className="py-10 px-6 text-center text-slate-700">
              <AlertCircle size={32} className="mx-auto text-rose-400 mb-2" aria-hidden="true" />
              <p className="font-semibold text-sm text-slate-900">No se pudo completar la búsqueda</p>
              <p className="text-xs text-slate-600 mt-1">{error}</p>
              <button
                type="button"
                onClick={performSearch}
                className="mt-4 px-4 py-2 bg-emerald-700 text-white text-xs font-medium rounded-lg hover:bg-emerald-800"
              >
                Reintentar
              </button>
            </div>
          )}

          {!error && results.length === 0 && query.length >= 2 && visibleActions.length === 0 && !loading && (
            <div className="py-10 px-6 text-center text-slate-700">
              <Search size={32} className="mx-auto text-slate-300 mb-2" aria-hidden="true" />
              <p className="font-semibold text-sm text-slate-900">Sin resultados para "{query}"</p>
              <p className="text-xs text-slate-600 mt-1">Prueba con otro término.</p>
            </div>
          )}

          {visibleActions.length > 0 && (
            <div className={`p-2 ${results.length > 0 ? 'border-t border-slate-100' : ''}`}>
              <p className="px-3 py-1.5 text-xs font-medium text-slate-500">Acciones rápidas</p>
              <div className="space-y-0.5">
                {visibleActions.map((action) => {
                  const Icon = action.Icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => handleActionSelect(action)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="p-2 rounded-lg bg-slate-100 text-slate-700 flex-shrink-0">
                        <Icon size={16} aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900">{action.label}</p>
                        <p className="text-xs text-slate-600">{action.desc}</p>
                      </div>
                      <ArrowRight size={14} className="text-slate-400" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!error && query.length < 2 && visibleActions.length === 0 && (
            <div className="py-10 px-6 text-center text-slate-600">
              <p className="text-xs font-medium">Escribe al menos 2 caracteres para buscar.</p>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 font-medium text-slate-800">
              <Command size={12} aria-hidden="true" /> K
            </span>
            <span>↑↓ navegar</span>
            <span>↵ abrir</span>
          </div>
          <span>SENNOVA CGAO</span>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearch;

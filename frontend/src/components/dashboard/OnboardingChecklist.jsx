import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Compass, X, ArrowRight } from 'lucide-react';
import Card from '../ui/Card';

const STEPS_BY_ROLE = {
  admin: [
    {
      id: 'admin-review-alerts',
      title: 'Revisa pendientes y vencimientos',
      desc: 'Identifica entregables vencidos o próximos del centro.',
      module: 'cronograma',
    },
    {
      id: 'admin-check-cvlac',
      title: 'Verifica el estado de CvLAC',
      desc: 'Asegura que los investigadores tengan su hoja de vida al día.',
      module: 'cvlac-admin',
    },
    {
      id: 'admin-export-reports',
      title: 'Genera consolidados y borradores',
      desc: 'Descarga reportes Excel/CSV o el borrador GTH-F-074 (.docx).',
      module: 'reportes',
    },
  ],
  investigador: [
    {
      id: 'inv-open-projects',
      title: 'Revisa tus proyectos activos',
      desc: 'Confirma datos básicos, equipo y avance documental.',
      module: 'proyectos',
    },
    {
      id: 'inv-sync-cvlac',
      title: 'Mantén al día tu perfil CvLAC',
      desc: 'Vincula tu enlace público de MinCiencias en tu perfil.',
      module: 'perfil',
    },
    {
      id: 'inv-download-gth',
      title: 'Prepara tu informe mensual',
      desc: 'Descarga el borrador editable GTH-F-074 (.docx) de este mes.',
      module: 'reportes',
    },
  ],
  aprendiz: [
    {
      id: 'apr-check-seedbed',
      title: 'Consulta tu semillero',
      desc: 'Conoce las líneas de investigación y el equipo vinculado.',
      module: 'semilleros',
    },
    {
      id: 'apr-check-schedule',
      title: 'Revisa tus próximos entregables',
      desc: 'Mantén presentes las fechas clave de tu proyecto.',
      module: 'cronograma',
    },
    {
      id: 'apr-explore-challenges',
      title: 'Explora los retos abiertos',
      desc: 'Descubre problemáticas regionales para proponer ideas.',
      module: 'retos',
    },
  ],
};

export function getOnboardingStorageKey(userId) {
  return `sennova_onboarding_${userId || 'anon'}`;
}

export function resetOnboardingChecklist(userId) {
  try {
    const key = getOnboardingStorageKey(userId);
    localStorage.setItem(key, JSON.stringify({ dismissed: false, completed: [] }));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function readState(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { dismissed: false, completed: [] };
    const parsed = JSON.parse(raw);
    return {
      dismissed: Boolean(parsed?.dismissed),
      completed: Array.isArray(parsed?.completed) ? parsed.completed : [],
    };
  } catch {
    return { dismissed: false, completed: [] };
  }
}

export default function OnboardingChecklist({ currentUser, onModuleAction }) {
  const role = currentUser?.rol;
  const steps = STEPS_BY_ROLE[role];
  const storageKey = useMemo(() => getOnboardingStorageKey(currentUser?.id), [currentUser?.id]);
  const [state, setState] = useState(() => readState(storageKey));

  if (!steps || state.dismissed) return null;

  const persist = (next) => {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleStep = (stepId) => {
    const exists = state.completed.includes(stepId);
    const completed = exists
      ? state.completed.filter((id) => id !== stepId)
      : [...state.completed, stepId];
    persist({ ...state, completed });
  };

  const dismiss = () => persist({ ...state, dismissed: true });

  const doneCount = steps.filter((s) => state.completed.includes(s.id)).length;
  const percent = Math.round((doneCount / steps.length) * 100);

  return (
    <Card
      aria-label="Primeros pasos"
      className="p-5 sm:p-6 bg-white border border-slate-200 shadow-sm rounded-2xl"
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200 shrink-0">
            <Compass size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900">
              Primeros pasos en SENNOVA
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {doneCount} de {steps.length} completados ({percent}%). Puedes ocultar esta guía cuando quieras.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Ocultar primeros pasos"
          title="Ocultar guía de primeros pasos"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-4">
        <div
          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {steps.map((step) => {
          const isDone = state.completed.includes(step.id);
          return (
            <div
              key={step.id}
              className={`p-3.5 rounded-xl border transition-colors flex flex-col gap-2 ${
                isDone ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  aria-label={isDone ? `Marcar pendiente: ${step.title}` : `Marcar completado: ${step.title}`}
                  aria-pressed={isDone}
                  className="mt-0.5 shrink-0 text-emerald-700 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-full"
                >
                  {isDone
                    ? <CheckCircle2 size={18} aria-hidden="true" />
                    : <Circle size={18} className="text-slate-400" aria-hidden="true" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-semibold ${isDone ? 'text-emerald-900 line-through' : 'text-slate-900'}`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-snug">{step.desc}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onModuleAction?.({ module: step.module })}
                className="self-start ml-7 inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950"
              >
                <span>Ir ahora</span>
                <ArrowRight size={12} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

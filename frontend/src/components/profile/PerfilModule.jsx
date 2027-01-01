import React, { useState, useEffect } from 'react';
import {
  Edit2, Save, Loader2, AlertCircle, CheckCircle, ExternalLink,
  FileText, Eye, Trash2, Upload, Hash, X, RefreshCw, Compass
} from 'lucide-react';
import { AuthAPI } from '../../api/auth';
import { CVLACAPI } from '../../api/cvlac';
import { DocumentosAPI } from '../../api/documentos';
import { API_URL, CVLAC_URL_PLACEHOLDER, CVLAC_BASE_URL } from '../../api/config';
import { resetOnboardingChecklist } from '../dashboard/OnboardingChecklist';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Badge from '../ui/Badge';
import ConfirmDialog from '../ui/ConfirmDialog';

const ESTADO_VARIANT = { 'Actualizado': 'success', 'Desactualizado': 'warning', 'Sin CVLAC': 'danger' };

const PerfilModule = ({ currentUser, onUpdateUser, onNotify }) => {
  const [user,         setUser]         = useState(currentUser);
  const [editing,      setEditing]      = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [message,      setMessage]      = useState(null);
  const [cvDocument,   setCvDocument]   = useState(null);
  const [uploadingCV,  setUploadingCV]  = useState(false);
  const [validandoURL, setValidandoURL] = useState(false);
  const [urlValida,    setUrlValida]    = useState(null);
  const [changingPass, setChangingPass] = useState(false);
  const [passData,     setPassData]     = useState({ old: '', new: '', confirm: '' });
  const [passError,    setPassError]    = useState(null);
  const [cvDeleteConfirm, setCvDeleteConfirm] = useState(false);

  useEffect(() => {
    setUser(currentUser);
    loadUser();
    loadCVDocument();
  }, [currentUser.id]);

  useEffect(() => {
    if (user.cv_lac_url?.includes('scienti')) validarURL(user.cv_lac_url);
  }, [user.cv_lac_url]);

  const notify = (text, type = 'success') => {
    setMessage({ text, type });
    onNotify?.(text, type);
    setTimeout(() => setMessage(null), 4000);
  };

  const loadUser = async () => {
    try {
      const u = await AuthAPI.getMe();
      if (u) setUser(u);
    } catch { /* silent */ }
  };

  const loadCVDocument = async () => {
    try {
      const estado = await CVLACAPI.estadoUsuario(currentUser.id);
      if (estado.tiene_pdf) {
        setCvDocument({
          id: estado.documento_id,
          nombre_archivo: `CVLAC_${estado.nombre}.pdf`,
          created_at: estado.ultima_actualizacion,
        });
      } else {
        setCvDocument(null);
      }
    } catch {
      setCvDocument(null);
    }
  };

  const validarURL = async (url) => {
    if (!url?.includes('scienti')) { setUrlValida(null); return; }
    setValidandoURL(true);
    try {
      const resultado = await CVLACAPI.validarURL(url);
      setUrlValida(resultado.es_valida);
    } catch {
      setUrlValida(false);
    }
    setValidandoURL(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        nombre: user.nombre,
        rol_sennova: user.rol_sennova || null,
        nivel_academico: user.nivel_academico || null,
        horas_mensuales: user.horas_mensuales || null,
        meses_vinculacion: user.meses_vinculacion || null,
        cv_lac_url: user.cv_lac_url || null,
        estado_cv_lac: user.estado_cv_lac || null,
        lineas_investigacion: user.lineas_investigacion || [],
      };
      const updated = await onUpdateUser(payload);
      setUser(updated);
      setEditing(false);
      notify('Perfil actualizado correctamente');
    } catch (err) {
      notify('Error al guardar: ' + err.message, 'error');
    }
    setSaving(false);
  };

  const handleCVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { notify('El archivo no puede superar 10 MB', 'error'); return; }
    if (file.type !== 'application/pdf') { notify('Solo se permiten archivos PDF', 'error'); return; }
    setUploadingCV(true);
    try {
      await CVLACAPI.subirPDF(file, currentUser.id);
      await loadCVDocument();
      setUser({ ...user, estado_cv_lac: 'Actualizado' });
      notify('CVLAC subido correctamente');
    } catch (err) {
      notify('Error al subir CV: ' + err.message, 'error');
    }
    setUploadingCV(false);
  };

  const handleCVDelete = () => setCvDeleteConfirm(true);

  const confirmCVDelete = async () => {
    try {
      await DocumentosAPI.delete(cvDocument.id);
      setCvDocument(null);
      setUser({ ...user, estado_cv_lac: 'sin CVLAC' });
      setCvDeleteConfirm(false);
      notify('CVLAC eliminado');
    } catch (err) {
      notify('Error al eliminar CV: ' + err.message, 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassError(null);
    if (passData.new !== passData.confirm) {
      setPassError('Las contraseñas nuevas no coinciden');
      return;
    }
    if (passData.new.length < 6) {
      setPassError('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    setChangingPass(true);
    try {
      await AuthAPI.changePassword(passData.old, passData.new);
      notify('Contraseña actualizada correctamente');
      setPassData({ old: '', new: '', confirm: '' });
    } catch (err) {
      setPassError(err.message || 'Error al cambiar contraseña');
    } finally {
      setChangingPass(false);
    }
  };

  const urlBorderClass =
    urlValida === true  ? 'border-emerald-300 focus-visible:ring-emerald-500' :
    urlValida === false ? 'border-rose-300 focus-visible:ring-rose-500' :
    'border-slate-200 focus-visible:ring-emerald-500';

  return (
    <div className="space-y-6 animate-fadeIn pb-20 max-w-4xl mx-auto">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Mi Perfil</h1>
        {!editing ? (
          <Button onClick={() => setEditing(true)} variant="primary">
            <Edit2 size={15} aria-hidden="true" /> Editar Perfil
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => setEditing(false)} variant="secondary">Cancelar</Button>
            <Button onClick={handleSave} variant="sena" disabled={saving}>
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} aria-hidden="true" />}
              Guardar
            </Button>
          </div>
        )}
      </div>

      {/* ── Inline message ── */}
      {message && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-sm font-medium border ${message.type === 'error' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}
          role="alert"
          aria-live="polite"
        >
          {message.type === 'error' ? <AlertCircle size={18} className="flex-shrink-0" aria-hidden="true" /> : <CheckCircle size={18} className="flex-shrink-0" aria-hidden="true" />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">

          {/* ── Personal info ── */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Información Personal</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Nombre completo"    value={user.nombre || ''}          onChange={(e) => setUser({ ...user, nombre: e.target.value })}           disabled={!editing} />
              <Input label="Email institucional"value={user.email  || ''}          disabled />
              
              {user.rol === 'aprendiz' ? (
                <>
                  <Input label="Número de Documento" value={user.documento || ''} onChange={(e) => setUser({ ...user, documento: e.target.value })} disabled={!editing} />
                  <Input label="Número de Celular"   value={user.celular || ''}   onChange={(e) => setUser({ ...user, celular: e.target.value })}   disabled={!editing} />
                  <Input label="Ficha de Caracterización" value={user.ficha || ''} onChange={(e) => setUser({ ...user, ficha: e.target.value })} disabled={!editing} />
                  <Input label="Programa de Formación"   value={user.programa_formacion || ''} onChange={(e) => setUser({ ...user, programa_formacion: e.target.value })} disabled={!editing} />
                </>
              ) : (
                <>
                  <Select
                    label="Rol SENNOVA"
                    options={['', 'Instructor Investigador', 'Líder de Semillero', 'Investigador Principal', 'Investigador Experto', 'Responsable de Proyecto', 'Dinamizador SENNOVA'].map(e => ({ value: e, label: e || 'Selecciona...' }))}
                    value={user.rol_sennova || ''}
                    onChange={(e) => setUser({ ...user, rol_sennova: e.target.value })}
                    disabled={!editing}
                  />
                  <Select
                    label="Nivel académico"
                    options={['', 'Técnico', 'Tecnólogo', 'Pregrado', 'Especialización', 'Maestría', 'Doctorado'].map(e => ({ value: e, label: e || 'Selecciona...' }))}
                    value={user.nivel_academico || ''}
                    onChange={(e) => setUser({ ...user, nivel_academico: e.target.value })}
                    disabled={!editing}
                  />
                  <Input label="Teléfono"   value={user.telefono  || ''} onChange={(e) => setUser({ ...user, telefono:  e.target.value })} disabled={!editing} />
                  <Input label="Extensión"  value={user.extension || ''} onChange={(e) => setUser({ ...user, extension: e.target.value })} disabled={!editing} />
                </>
              )}
            </div>
          </Card>

          {/* ── Institutional info ── */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Información Institucional</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Sede"     value={user.sede     || 'CGAO Vélez'} disabled />
              <Input label="Regional" value={user.regional || 'Santander'}  disabled />
              {user.rol !== 'aprendiz' && (
                <>
                  <Input label="Horas mensuales"       type="number" value={user.horas_mensuales   || ''} onChange={(e) => setUser({ ...user, horas_mensuales:   e.target.value ? parseInt(e.target.value) : null })} disabled={!editing} />
                  <Input label="Meses de vinculación"  type="number" value={user.meses_vinculacion || ''} onChange={(e) => setUser({ ...user, meses_vinculacion: e.target.value ? parseInt(e.target.value) : null })} disabled={!editing} />
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">

          {/* ── CVLAC ── */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">CVLAC</h3>
            <div className="space-y-4">

              {/* URL field */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <label className="text-sm font-medium text-slate-700" htmlFor="cvlac-url">URL CVLAC</label>
                  {validandoURL && <Loader2 size={13} className="animate-spin text-slate-400" aria-label="Validando URL" />}
                  {urlValida === true  && <CheckCircle  size={13} className="text-emerald-500" aria-label="URL válida" />}
                  {urlValida === false && <AlertCircle  size={13} className="text-rose-500"    aria-label="URL inválida" />}
                </div>
                <div className="flex gap-2">
                  <input
                    id="cvlac-url"
                    type="url"
                    value={user.cv_lac_url || ''}
                    onChange={(e) => setUser({ ...user, cv_lac_url: e.target.value })}
                    disabled={!editing}
                    className={`flex-1 px-3 py-2 border rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors disabled:bg-slate-50 disabled:text-slate-500 ${urlBorderClass}`}
                    placeholder={CVLAC_URL_PLACEHOLDER}
                  />
                  {user.cv_lac_url && (
                    <div className="flex gap-1">
                      <button
                        onClick={async () => {
                          try {
                            setValidandoURL(true);
                            const res = await CVLACAPI.importar(user.cv_lac_url);
                            notify(`¡Éxito! Se importaron ${res.importados} productos desde tu CvLAC.`);
                          } catch (err) {
                            notify('Error al sincronizar: ' + err.message, 'error');
                          } finally {
                            setValidandoURL(false);
                          }
                        }}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-indigo-100 flex items-center gap-2"
                        title="Sincronizar producción desde CvLAC"
                        disabled={validandoURL}
                      >
                        {validandoURL ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                        <span className="text-[11px] font-semibold">Sincronizar</span>
                      </button>
                      <a
                        href={user.cv_lac_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 border border-emerald-100"
                        aria-label="Abrir CVLAC en nueva pestaña"
                      >
                        <ExternalLink size={16} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
                {urlValida === false && (
                  <p className="text-xs text-rose-600 mt-1">
                    URL inválida. Formato esperado: {CVLAC_BASE_URL.replace('http://', '').replace('https://', '')}/cvlac/visualizador/...
                  </p>
                )}
              </div>

              {/* Estado badge */}
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Estado CVLAC</p>
                <Badge variant={ESTADO_VARIANT[user.estado_cv_lac] || 'danger'} dot>
                  {user.estado_cv_lac || 'Sin CVLAC'}
                </Badge>
                {editing && (
                  <Select
                    label=""
                    options={['Actualizado', 'Desactualizado', 'Sin CVLAC'].map(v => ({ value: v, label: v }))}
                    value={user.estado_cv_lac || 'Sin CVLAC'}
                    onChange={(e) => setUser({ ...user, estado_cv_lac: e.target.value })}
                    className="mt-2"
                  />
                )}
              </div>

              {/* CV PDF */}
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Documento CVLAC (PDF)</p>
                {cvDocument ? (
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText size={16} className="text-emerald-600 flex-shrink-0" aria-hidden="true" />
                        <span className="text-sm text-emerald-700 whitespace-normal break-words">{cvDocument.nombre_archivo}</span>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                        <a
                          href={`${API_URL}/documentos/${cvDocument.id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          aria-label="Ver documento CVLAC"
                        >
                          <Eye size={15} aria-hidden="true" />
                        </a>
                        <button
                          onClick={handleCVDelete}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          aria-label="Eliminar CVLAC"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Subido el {new Date(cvDocument.created_at).toLocaleDateString('es-CO')}
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <p className="text-sm text-slate-500 mb-3">No hay CVLAC subido</p>
                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-emerald-500 focus-within:ring-offset-2">
                      {uploadingCV ? <><Loader2 size={15} className="animate-spin" /> Subiendo...</> : <><Upload size={15} aria-hidden="true" /> Subir CV PDF</>}
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handleCVUpload}
                        disabled={uploadingCV}
                        className="sr-only"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* ── Research lines ── */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Líneas de Investigación</h3>
            <div className="space-y-2">
              {(user.lineas_investigacion || []).map((linea, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <Hash size={13} className="text-slate-400 flex-shrink-0" aria-hidden="true" />
                  <span className="text-sm flex-1 min-w-0 whitespace-normal break-words">{linea}</span>
                  {editing && (
                    <button
                      onClick={() => setUser({ ...user, lineas_investigacion: user.lineas_investigacion.filter((_, i) => i !== idx) })}
                      className="ml-auto text-rose-400 hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
                      aria-label={`Eliminar línea "${linea}"`}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              {editing && (
                <input
                  type="text"
                  placeholder="Nueva línea... (Enter para agregar)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                      setUser({ ...user, lineas_investigacion: [...(user.lineas_investigacion || []), e.target.value.trim()] });
                      e.target.value = '';
                    }
                  }}
                />
              )}
            </div>
          </Card>

          {/* ── Security / Password ── */}
          <Card className="p-5 border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Seguridad y Acceso</h3>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <Input label="Contraseña Actual" type="password" value={passData.old} onChange={(e) => setPassData({ ...passData, old: e.target.value })} required />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Nueva Contraseña" type="password" value={passData.new} onChange={(e) => setPassData({ ...passData, new: e.target.value })} required />
                <Input label="Confirmar Nueva" type="password" value={passData.confirm} onChange={(e) => setPassData({ ...passData, confirm: e.target.value })} required />
              </div>
              
              {passError && (
                <div className="p-3 bg-rose-50 text-rose-600 text-xs font-bold rounded-lg border border-rose-100 flex items-center gap-2">
                  <AlertCircle size={14} /> {passError}
                </div>
              )}
              
              <Button 
                type="submit" 
                variant="primary" 
                className="w-full justify-center" 
                disabled={changingPass || !passData.old || !passData.new}
              >
                {changingPass ? <Loader2 size={15} className="animate-spin" /> : 'Actualizar Contraseña'}
              </Button>
            </form>
          </Card>

          <Card className="p-4 border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Compass size={16} className="text-emerald-700 shrink-0" aria-hidden="true" />
              <p className="text-xs text-slate-600">
                ¿Necesitas ayuda inicial? Vuelve a mostrar la guía de primeros pasos en Inicio.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                resetOnboardingChecklist(currentUser?.id);
                notify('Guía de primeros pasos reactivada en Inicio');
              }}
            >
              Mostrar guía
            </Button>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        isOpen={cvDeleteConfirm}
        onClose={() => setCvDeleteConfirm(false)}
        onConfirm={confirmCVDelete}
        title="¿Eliminar CVLAC?"
        description="¿Estás seguro de que deseas eliminar el CVLAC subido? Esta acción no se puede deshacer."
        confirmText="Eliminar CVLAC"
        variant="danger"
      />
    </div>
  );
};

export default PerfilModule;

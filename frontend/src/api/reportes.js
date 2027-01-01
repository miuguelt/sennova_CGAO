/**
 * API de Reportes SENNOVA
 * Generación de reportes consolidados para reportes a nivel nacional
 */

import { API_URL, fetchAPI } from './config';

const API_BASE = '/reportes';

/**
 * Descarga un archivo desde el servidor
 */
function downloadBlob(blob, filename) {
  if (typeof window === 'undefined' || !window.URL) return;
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

/**
 * Obtiene el token de autenticación del localStorage
 */
function getAuthHeaders() {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

export const ReportesAPI = {
  /**
   * Descarga la matriz descriptiva anual de indicadores por investigador
   */
  async descargarIndicadoresMinciencias(año = null) {
    const params = new URLSearchParams();
    if (año) params.append('año', año);
    const response = await fetch(`${API_URL}${API_BASE}/indicadores-minciencias?${params}`, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      throw new Error('Error generando la matriz de indicadores de MinCiencias');
    }

    const blob = await response.blob();
    const filename = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') ||
                     `matriz_indicadores_minciencias${año ? `_${año}` : ''}.xlsx`;

    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  /**
   * Genera reporte consolidado de proyectos en Excel / CSV
   */
  async descargarConsolidadoProyectos(año = null, formato = 'excel') {
    const params = new URLSearchParams();
    if (año) params.append('año', año);
    params.append('formato', formato);
    
    const response = await fetch(`${API_URL}${API_BASE}/proyectos-consolidado?${params}`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error generando reporte de proyectos');
    }
    
    const blob = await response.blob();
    const filename = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || 
                     `consolidado_proyectos.${formato === 'excel' ? 'xlsx' : 'csv'}`;
    
    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  async consolidadoProyectos(options = {}) {
    const params = new URLSearchParams(options).toString();
    return fetchAPI(`${API_BASE}/proyectos-consolidado?${params}`);
  },

  /**
   * Genera reporte consolidado de grupos en Excel / CSV
   */
  async descargarConsolidadoGrupos(formato = 'excel') {
    const params = new URLSearchParams();
    params.append('formato', formato);
    
    const response = await fetch(`${API_URL}${API_BASE}/grupos-consolidado?${params}`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error generando reporte de grupos');
    }
    
    const blob = await response.blob();
    const filename = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || 
                     `consolidado_grupos.${formato === 'excel' ? 'xlsx' : 'csv'}`;
    
    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  async consolidadoGrupos(options = {}) {
    const params = new URLSearchParams(options).toString();
    return fetchAPI(`${API_BASE}/grupos-consolidado?${params}`);
  },

  /**
   * Genera reporte consolidado de productos en Excel / CSV
   */
  async descargarConsolidadoProductos(año = null, verificadosOnly = false, formato = 'excel') {
    const params = new URLSearchParams();
    if (año) params.append('año', año);
    params.append('verificados_only', verificadosOnly);
    params.append('formato', formato);
    
    const response = await fetch(`${API_URL}${API_BASE}/productos-consolidado?${params}`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error generando reporte de productos');
    }
    
    const blob = await response.blob();
    const filename = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || 
                     `consolidado_productos.${formato === 'excel' ? 'xlsx' : 'csv'}`;
    
    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  async consolidadoProductos(options = {}) {
    const params = new URLSearchParams(options).toString();
    return fetchAPI(`${API_BASE}/productos-consolidado?${params}`);
  },

  /**
   * Genera reporte consolidado de semilleros en Excel / CSV
   */
  async descargarConsolidadoSemilleros(formato = 'excel') {
    const params = new URLSearchParams();
    params.append('formato', formato);
    
    const response = await fetch(`${API_URL}${API_BASE}/semilleros-consolidado?${params}`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error generando reporte de semilleros');
    }
    
    const blob = await response.blob();
    const filename = response.headers.get('content-disposition')?.split('filename=')[1]?.replace(/"/g, '') || 
                     `consolidado_semilleros.${formato === 'excel' ? 'xlsx' : 'csv'}`;
    
    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  async consolidadoSemilleros(options = {}) {
    const params = new URLSearchParams(options).toString();
    return fetchAPI(`${API_BASE}/semilleros-consolidado?${params}`);
  },

  /**
   * Obtiene estadísticas resumidas para el dashboard de reportes
   */
  async getEstadisticasResumen() {
    try {
      const res = await fetchAPI(`${API_BASE}/estadisticas-resumen`);
      if (res !== undefined) return res;
    } catch {
      // Fallback to direct fetch
    }
    const response = await fetch(`${API_URL}${API_BASE}/estadisticas-resumen`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error obteniendo estadísticas');
    }
    
    return response.json();
  },

  /**
   * Genera reporte de talento humano (investigadores) en Excel / CSV
   */
  async descargarConsolidadoTalento(formato = 'excel') {
    const params = new URLSearchParams();
    params.append('formato', formato);
    
    const response = await fetch(`${API_URL}${API_BASE}/talento-consolidado?${params}`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error generando reporte de talento');
    }
    
    const blob = await response.blob();
    const filename = `consolidado_talento_sennova.${formato === 'excel' ? 'xlsx' : 'csv'}`;
    
    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  /**
   * Genera certificado de participación de investigador en PDF
   */
  async descargarCertificadoInvestigador(userId) {
    const response = await fetch(`${API_URL}${API_BASE}/investigador/${userId}/certificado`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Error generando certificado');
    }
    
    const blob = await response.blob();
    const filename = `certificado_investigacion_${userId}.pdf`;
    
    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  /**
   * Descarga el borrador editable (.docx) del informe mensual de actividades (referencia GTH-F-074)
   */
  async descargarGthF074({ año = null, mes = null, userId = null } = {}) {
    const params = new URLSearchParams();
    if (año) params.append('año', año);
    if (mes) params.append('mes', mes);
    if (userId) params.append('user_id', userId);
    const query = params.toString();
    const response = await fetch(`${API_URL}${API_BASE}/gth-f-074${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      throw new Error('Error generando el borrador GTH-F-074');
    }

    const blob = await response.blob();
    const header = response.headers.get('content-disposition') || '';
    const match = header.match(/filename="?([^";]+)"?/i);
    const filename = match?.[1] || `borrador_GTH-F-074${año ? `_${año}` : ''}${mes ? `_${String(mes).padStart(2, '0')}` : ''}.docx`;

    downloadBlob(blob, filename);
    return { success: true, filename };
  },

  /**
   * Registra un sello de revisión trazable en el historial de auditoría del servidor
   */
  async registrarSello({ tipo_reporte = 'Reporte ejecutivo', detalle = null } = {}) {
    return fetchAPI(`${API_BASE}/sello-revision`, {
      method: 'POST',
      body: JSON.stringify({ tipo_reporte, detalle }),
    });
  },

  /**
   * Obtiene los sellos de revisión más recientes persistidos en el servidor
   */
  async listarSellosRecientes(limit = 5) {
    return fetchAPI(`${API_BASE}/sellos-recientes?limit=${encodeURIComponent(limit)}`);
  }
};

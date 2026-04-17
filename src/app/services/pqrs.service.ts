// En tu servicio Angular
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { environment } from '../env/enviroment';
import { catchError, Observable, tap, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PqrsService {
  // ====================
  // PROPIEDADES
  // ====================
  private apiUrl = environment.apiUrl;
  private filesUrl = environment.filesUrl;

  constructor(private http: HttpClient) { }

  // ====================
  // MÉTODOS PÚBLICOS
  // ====================
  verificarPdfs(idPqrs: number): Observable<{ cliente: boolean; interno: boolean }> {
    return this.http.get<{ cliente: boolean; interno: boolean }>(
      `${this.apiUrl}pqrs/archivos/verificar_pdfs.php?id=${idPqrs}`
    );
  }

  // --------------------------------------------------
  // CREACIÓN Y REGISTRO
  // --------------------------------------------------

  /**
   * Crear solicitud (pública)
   */
  crearPQRS(payload: any): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}pqrs/registrar/registrarSolicitud.php`,
      payload
    );
  }

  // --------------------------------------------------
  // ESTADÍSTICAS Y CONFIGURACIONES
  // --------------------------------------------------

  /**
   * Obtener estadísticas del sistema
   */
  obtenerEstadisticas(meses: number = 12): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/estadisticas/estadisticas.php?meses=${meses}`
    );
  }

  /**
   * Obtener tipos de PQRS
   */
  getTiposPQRS(): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/obtener/obtenerTipos.php`
    );
  }

  /**
   * Obtener tipos de documento
   */
  getTiposDocumento(): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/obtener/obtenerTDCTO.php`
    );
  }

  /**
   * Obtener subcategorías por tipo de PQRS
   */
  getSubtiposPQRS(tipoId: number): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/obtener/obtenerSubTipos.php?tipo_id=${tipoId}`
    );
  }

  /**
   * Obtener lista de usuarios
   */
  obtenerUsuarios(): Observable<any> {
    return this.http.get<any>(
      `${environment.apiUrl}pqrs/obtener/obtenerUsuarios.php`
    );
  }

  // --------------------------------------------------
  // ASIGNACIÓN Y GESTIÓN
  // --------------------------------------------------

  /**
   * Asignar responsable a una PQRS
   */
  asignarResponsable(
    idPqrs: number,
    idUsuarioLogueado: number,
    idResponsable: number
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}pqrs/registrar/registrarResponsable.php`,
      {
        id_pqrs: idPqrs,
        id_usuario_logueado: idUsuarioLogueado,
        id_responsable: idResponsable
      }
    );
  }

  /**
   * Confirmar asignación (simple - sin archivos)
   */
  confirmarAsignacion(
    idPqrs: number,
    estado: number,
    observacion: string,
    idUsuario: number
  ): Observable<any> {
    const body = {
      id_pqrs: idPqrs,
      estado: estado,
      observacion: observacion,
      id_usuario: idUsuario
    };

    return this.http.post<any>(
      `${this.apiUrl}pqrs/registrar/confirmarAsignacion.php`,
      body
    );
  }

  // En tu PqrsService
  confirmarAsignacionConEliminacion(formData: FormData): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}pqrs/registrar/confirmarAsignacion.php`,
      formData
    );
  }

  /**
   * Confirmar asignación (con archivos adjuntos)
   */
  confirmarAsignacionArchivos(formData: FormData): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}pqrs/registrar/confirmarAsignacion.php`,
      formData
    );
  }

  /**
   * Finalizar PQRS
   */
  finalizarPqrs(idPqrs: number, observacion: string, idUsuario: number): Observable<any> {
    const url = `${this.apiUrl}pqrs/registrar/confirmacionGerencia.php`;

    // ✅ IMPORTANTE: Usar exactamente los mismos nombres que espera el backend
    const body = {
      id_pqrs: idPqrs,
      estado: 1,
      observacion: observacion,
      id_usuario: idUsuario
    };

    console.log('🚀 Enviando a backend:', body);

    return this.http.post<any>(url, body, {
      headers: { 'Content-Type': 'application/json' }
    }).pipe(
      tap(response => console.log('✅ Respuesta del backend:', response)),
      catchError(error => {
        console.error('❌ Error en la petición:', error);
        return throwError(() => error);
      })
    );
  }


  enviarCorreccion(idPqrs: number, observacion: string, idUsuario: number): Observable<any> {
    const data = {
      id_pqrs: idPqrs,
      estado: 6, // Nuevo estado para corrección
      observacion: observacion,
      id_usuario: idUsuario
    };

    return this.http.post<any>(`${this.apiUrl}pqrs/registrar/confirmacionGerencia.php`, data).pipe(
      catchError(this.handleError)
    );
  }
  // --------------------------------------------------
  // CONSULTAS Y LISTADOS
  // --------------------------------------------------

  /**
   * Obtener PQRS activas por responsable (paginadas)
   */
  obtenerPqrs(
    id_responsable: number,
    page: number = 1,
    limit: number = 10
  ): Observable<any> {
    return this.http.get<any>(
      `${environment.apiUrl}pqrs/obtener/obtenerPqrs.php?id_responsable=${id_responsable}&page=${page}&limit=${limit}`
    );
  }

  obtenerPqrsRetrasadas(
    id_responsable: number,
    page: number = 1,
    limit: number = 10
  ): Observable<any> {
    return this.http.get<any>(
      `${environment.apiUrl}pqrs/obtener/obtenerPqrs_retrasadas.php?id_responsable=${id_responsable}&page=${page}&limit=${limit}`
    );
  }

  /**
   * Obtener historial de PQRS por responsable (paginadas)
   */
  obtenerPqrs_historico(
    id_responsable: number,
    page: number = 1,
    limit: number = 10
  ): Observable<any> {
    return this.http.get<any>(
      `${environment.apiUrl}pqrs/obtener/obtenerPqrs_historico.php?id_responsable=${id_responsable}&page=${page}&limit=${limit}`
    );
  }

  /**
   * Obtener PQRS por ID específico
   */
  obtenerPqrsPorId(id: number): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/obtener/obtenerPqrs_id.php?id=${id}`
    );
  }

  obtenerPqrsPorId_Eliminar(id: number): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/obtener/obtenerPqrs_id_eliminar.php?id=${id}`
    );
  }

  // En tu PqrsService
  descargarPdfCliente(id: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}pqrs/archivos/descargarPdfCliente.php?id=${id}`,
      { responseType: 'blob' }
    );
  }

  descargarPdfInterno(id: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}pqrs/archivos/descargarPdfInterno.php?id=${id}`,
      { responseType: 'blob' }
    );
  }

  // obtenerPqrs_id_clientes
  /**
   * Obtener observaciones de una PQRS
   */
  obtenerObservaciones(idPqrs: number): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}pqrs/obtener/obtenerObservaciones.php?id=${idPqrs}`
    );
  }

  // --------------------------------------------------
  // ARCHIVOS Y DESCARGAS
  // --------------------------------------------------

  /**
   * Subir archivos de validación
   */
  subirArchivosValidacion(formData: FormData): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/subir_archivos_validacion.php`,
      formData
    );
  }

  eliminarArchivo(archivoId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}pqrs/archivos/eliminar-archivo/${archivoId}`);
  }

  /**
   * Descargar archivo por ruta
   */
  descargarArchivo(rutaArchivo: string): Observable<Blob> {
    const nombreArchivo = rutaArchivo.split('/').pop() || rutaArchivo;
    const url = `${this.apiUrl}pqrs/archivos/descargar.php?file=${encodeURIComponent(nombreArchivo)}`;

    return this.http.get(url, { responseType: 'blob' });
  }

  /**
   * Obtener URL completa para un archivo
   */
  getFileUrl(rutaArchivo: string): string {
    return `${this.filesUrl}${rutaArchivo}`;
  }

  /**
   * Exportar PQRS a Excel
   */
  descargarExcelPQRS(filtros?: any): Observable<any> {
    console.log('🔍 Llamando a exportar con filtros:', filtros);

    let params = new HttpParams();

    if (filtros) {
      if (filtros.fecha_inicio) {
        params = params.set('fecha_inicio', filtros.fecha_inicio);
        console.log('📅 Fecha inicio:', filtros.fecha_inicio);
      }
      if (filtros.fecha_fin) {
        params = params.set('fecha_fin', filtros.fecha_fin);
        console.log('📅 Fecha fin:', filtros.fecha_fin);
      }
      if (filtros.tipo_filtro) {
        params = params.set('tipo_filtro', filtros.tipo_filtro);
        console.log('🔧 Tipo filtro:', filtros.tipo_filtro);
      }
    }

    const url = `${this.apiUrl}pqrs/archivos/exportarExcel.php`;
    console.log('🌐 URL de consulta:', url);
    console.log('📤 Parámetros:', params.toString());

    return this.http.get(url, { params }).pipe(
      tap(response => {
        console.log('✅ Respuesta del servidor:', response);
      }),
      catchError(error => {
        console.error('❌ Error en la exportación:', error);
        return throwError(() => error);
      })
    );
  }

  descargarExcelPQRS_Usuario(id_responsable: number): Observable<any> {
    return this.http.get(`${this.apiUrl}pqrs/archivos/exportarExcel_usuario.php?id_responsable=${id_responsable}`);
  }

  descargarExcelPQRS_auditor(): Observable<any> {
    return this.http.get(`${this.apiUrl}pqrs/archivos/exportarExcel_usuario.php`);
  }


  // ====================
  // MANEJO DE ERRORES
  // ====================

  private handleError(error: any) {
    console.error('❌ Error HTTP:', error);
    return throwError(() => error);
  }
}

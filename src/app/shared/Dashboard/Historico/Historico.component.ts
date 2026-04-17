import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import Swal from 'sweetalert2';

import { PqrsService } from '../../../services/pqrs.service';
import { LoadingService } from '../../../services/loading.service';
import { ModalsComponent } from "../../modals/modals.component";

import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

@Component({
  selector: 'app-tablas-general-component',
  imports: [
    CommonModule,
    FormsModule,
    MatPaginatorModule,
    MatTableModule,
    RouterModule,
    ModalsComponent
  ],
  templateUrl: './Historico.component.html',
})
export class HistoricoComponent implements OnInit {
  // ============================================
  // SECCIÓN 1: PROPIEDADES DE DATOS PRINCIPALES
  // ============================================
  // Datos de PQRS
  pqrs: any[] = [];
  total: number = 0;
  page: number = 1;
  limit: number = 10;
  totalPages: number = 0;
  pageNumbers: number[] = [];

  // filtros
  searchTerm: string = '';
  filtroEstado: string = '';
  filtroTipo: string = '';

  // pqrs filtrados
  filteredPQRS: any[] = [];

  // Usuario actual
  currentUser: any = null;

  imagenPreviewUrl: SafeResourceUrl | null = null;
  isImagePreviewOpen = false;

  // ============================================
  // SECCIÓN 2: PROPIEDADES DE MODALES
  // ============================================
  // Modal principal (detalles)
  isModalVisible: boolean = false;
  pqrsSeleccionado: any = null;


  isModalPdfVisible: boolean = false;

  // Modal de archivos
  existePdfCliente = false;
  existePdfInterno = false;

  isFileModalVisible: boolean = false;
  archivosPQRS: any[] = [];
  archivoActualIndex: number = 0;
  archivoActual: any = null;
  esImagen: boolean = false;
  esPDF: boolean = false;

  // ============================================
  // SECCIÓN 3: PROPIEDADES DE ESTADO
  // ============================================
  isLoading: boolean = false;

  // ============================================
  // SECCIÓN 4: NUEVAS PROPIEDADES PARA EXPORTACIÓN
  // ============================================
  // Modal de exportación Excel
  isExportModalVisible: boolean = false;
  fechaInicioExport: string = '';
  fechaFinExport: string = '';

  // ============================================
  // SECCIÓN 5: CONSTRUCTOR Y LIFECYCLE
  // ============================================
  constructor(
    public pqrsService: PqrsService,
    private loadingService: LoadingService,
    private sanitizer: DomSanitizer
  ) { }

  readonly Math = Math;

  get mostrarHasta(): number {
    return Math.min(this.page * this.limit, this.total);
  }

  ngOnInit() {
    this.initializeComponent();
  }

  // ============================================
  // SECCIÓN 6: MÉTODOS DE INICIALIZACIÓN
  // ============================================
  private initializeComponent(): void {
    this.currentUser = this.getCurrentUser();

    if (!this.currentUser) {
      Swal.fire('Error', 'Usuario no autenticado', 'error');
      return;
    }

    this.cargarPQRS();
  }

  // Modal de imagen grande
  abrirImagenGrande(rutaArchivo: string): void {
    console.log('📸 Abriendo imagen grande - Ruta:', rutaArchivo);

    if (!rutaArchivo) {
      console.error('❌ Ruta de archivo vacía');
      Swal.fire('Error', 'No se pudo obtener la imagen', 'error');
      return;
    }

    // Generar la URL
    this.imagenPreviewUrl = this.obtenerUrlArchivo(rutaArchivo);
    console.log('🔗 URL generada:', this.imagenPreviewUrl);

    // Abrir el modal
    this.isImagePreviewOpen = true;
    console.log('✅ Modal abierto:', this.isImagePreviewOpen);
  }

  cerrarImagenGrande(): void {
    this.isImagePreviewOpen = false;
    this.imagenPreviewUrl = null;
    console.log('🚪 Modal de imagen cerrado');
  }

  getCurrentUser(): any {
    return JSON.parse(localStorage.getItem('currentUser') || 'null');
  }

  // ============================================
  // SECCIÓN 7: MÉTODOS DE CARGA DE DATOS
  // ============================================
  cargarPQRS(): void {
    this.isLoading = true;
    this.loadingService.show();

    this.pqrsService
      .obtenerPqrs_historico(this.currentUser.id, this.page, this.limit)
      .subscribe({
        next: (res) => {
          this.pqrs = res.data;
          this.total = res.total;
          this.calcularPaginas();
          this.filteredPQRS = [...this.pqrs];
        },
        error: (err) => console.error(err),
        complete: () => {
          this.isLoading = false;
          this.loadingService.hide();
        }
      });
  }

  refreshTabla(): void {
    this.searchTerm = '';
    this.filtroEstado = '';
    this.filtroTipo = '';

    this.cargarPQRS();
  }

  // ============================================
  // SECCIÓN 8: MÉTODOS DE PAGINACIÓN
  // ============================================
  calcularPaginas(): void {
    this.totalPages = Math.ceil(this.total / this.limit);
    this.pageNumbers = Array(this.totalPages).fill(0).map((_, i) => i + 1);
  }

  cambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPages) {
      this.page = nuevaPagina;
      this.cargarPQRS();
    }
  }

  filterPQRS() {
    this.filteredPQRS = this.pqrs.filter(item => {
      const matchesSearch = this.searchTerm
        ? item.id.toString().includes(this.searchTerm) ||
        item.solicitante.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        (item.subtipo && item.subtipo.toLowerCase().includes(this.searchTerm.toLowerCase()))
        : true;

      const matchesEstado = this.filtroEstado ? item.estado.toLowerCase() === this.filtroEstado.toLowerCase() : true;
      const matchesTipo = this.filtroTipo ? item.tipo.toLowerCase() === this.filtroTipo.toLowerCase() : true;

      return matchesSearch && matchesEstado && matchesTipo;
    });
  }


  // ============================================
  // SECCIÓN 9: MÉTODOS DE EXPORTACIÓN EXCEL
  // ============================================
  abrirModalExportar(): void {
    // Establecer fechas por defecto (último mes)
    const hoy = new Date();
    const haceUnMes = new Date();
    haceUnMes.setMonth(hoy.getMonth() - 1);

    this.fechaInicioExport = this.formatearFecha(haceUnMes);
    this.fechaFinExport = this.formatearFecha(hoy);

    this.isExportModalVisible = true;
  }

  cerrarModalExportar(): void {
    this.isExportModalVisible = false;
  }

  formatearFecha(fecha: Date): string {
    return fecha.toISOString().split('T')[0];
  }

  exportarConFechas(): void {
    this.cerrarModalExportar();

    // Validar que fecha fin no sea menor que fecha inicio
    if (this.fechaInicioExport && this.fechaFinExport) {
      const inicio = new Date(this.fechaInicioExport);
      const fin = new Date(this.fechaFinExport);

      if (fin < inicio) {
        Swal.fire({
          icon: 'error',
          title: 'Error en fechas',
          text: 'La fecha fin no puede ser menor que la fecha inicio'
        });
        return;
      }
    }

    this.exportToExcel();
  }

  exportToExcel(): void {
    console.log('🚀 Iniciando exportación...');
    console.log('📅 Fecha inicio:', this.fechaInicioExport);
    console.log('📅 Fecha fin:', this.fechaFinExport);
    console.log('🔧 Tipo filtro:', this.tipoFiltroExport);

    this.loadingService.show();

    // Crear objeto de parámetros para el servicio
    const params: any = {};

    if (this.fechaInicioExport && this.fechaInicioExport.trim()) {
      params.fecha_inicio = this.fechaInicioExport;
    }

    if (this.fechaFinExport && this.fechaFinExport.trim()) {
      params.fecha_fin = this.fechaFinExport;
    }

    if (this.tipoFiltroExport && this.tipoFiltroExport) {
      params.tipo_filtro = this.tipoFiltroExport;
    }

    console.log('📦 Parámetros a enviar:', params);

    this.pqrsService.descargarExcelPQRS(params).subscribe({
      next: (resp) => {
        console.log('📨 Respuesta recibida:', resp);
        this.loadingService.hide();

        if (!resp) {
          console.error('❌ Respuesta vacía del servidor');
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'El servidor no respondió correctamente'
          });
          return;
        }

        if (!resp.ok || !resp.data?.length) {
          console.warn('⚠️ Sin datos para exportar', resp);

          let mensaje = 'No hay datos para exportar';
          if (this.fechaInicioExport || this.fechaFinExport) {
            mensaje += ' en el rango de fechas seleccionado';
          }

          Swal.fire({
            icon: 'warning',
            title: 'Sin datos',
            text: mensaje,
            footer: 'Intenta con otro rango de fechas'
          });
          return;
        }

        console.log(`📊 Datos para exportar: ${resp.data.length} registros`);
        this.generarExcel(resp.data);
      },
      error: (err) => {
        this.loadingService.hide();
        console.error('❌ Error completo en exportación:', err);
        console.error('❌ Estado del error:', err.status);
        console.error('❌ Mensaje del error:', err.message);
        console.error('❌ Error completo:', err);

        let mensajeError = 'Ocurrió un error al generar el archivo Excel';

        if (err.status === 0) {
          mensajeError = 'No se pudo conectar con el servidor. Verifica tu conexión.';
        } else if (err.status === 404) {
          mensajeError = 'El servicio de exportación no se encuentra. Contacta al administrador.';
        } else if (err.status === 500) {
          mensajeError = 'Error interno del servidor. Contacta al administrador.';
        }

        Swal.fire({
          icon: 'error',
          title: 'Error en exportación',
          text: mensajeError,
          footer: `Código: ${err.status || 'Desconocido'}`
        });
      }
    });
  }

  tipoFiltroExport(arg0: string, tipoFiltroExport: any) {
    throw new Error('Method not implemented.');
  }

  generarExcel(data: any[]): void {
    console.log('📊 Generando Excel con datos:', data);

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('PQRS', {
        views: [{ state: 'frozen', ySplit: 1 }]
      });

      // COLUMNAS MÁS SIMPLIFICADAS PARA PRUEBA
      worksheet.columns = [
        { header: 'CONSECUTIVO', key: 'id', width: 16 },
        { header: 'FECHA REGISTRO', key: 'fecha_registro', width: 22 },
        { header: 'DIA REGISTRO', key: 'dia_registro', width: 18},
        { header: 'NOMBRE COMPLETO', key: 'cliente_nombre_completo', width: 35 },
        { header: 'CORREO', key: 'cliente_correo', width: 32 },
        { header: 'TELÉFONO', key: 'cliente_telefono', width: 18 },
        { header: 'UBICACION', key: 'cliente_ubicacion', width: 30 },
        { header: 'TIPO PQRSF', key: 'tipo_pqrs', width: 20 },
        { header: 'SUBTIPO', key: 'subtipo_pqrs', width: 45 },
        { header: 'ESTADO ACTUAL', key: 'estado_actual', width: 18 },
        { header: 'RESPONSABLE', key: 'responsable_actual', width: 30 },
        { header: 'AREA RESPONSABLE', key: 'area_responsable', width: 30 },
        { header: 'MOTIVO', key: 'motivo', width: 45 },
        { header: 'RESPUESTA AL CLIENTE', key: 'respuesta_cliente', width: 45 },
        { header: 'ARCHIVOS ADJUNTOS', key: 'archivos_adjuntos', width: 50 }
      ];


      // AGREGAR FILAS
      data.forEach((item: any, index: number) => {
        console.log(`📝 Fila ${index + 1}:`, item);
        worksheet.addRow({
          id: item.id ?? '',
          fecha_registro: item.fecha_registro ?? '',
          dia_registro: item.dia_registro ?? '',
          cliente_nombre_completo: item.cliente_nombre_completo ?? '',
          cliente_correo: item.cliente_correo ?? '',
          cliente_telefono: item.cliente_telefono ?? '',
          cliente_ubicacion: item.cliente_ubicacion ?? '',
          tipo_pqrs: item.tipo_pqrs ?? '',
          subtipo_pqrs: item.subtipo_pqrs ?? '',
          estado_actual: item.estado_actual ?? '',
          responsable_actual: item.responsable_actual ?? '',
          area_responsable: item.area_responsable ?? '',
          motivo: item.motivo ?? '',
          respuesta_cliente: item.respuesta_cliente ?? '',
          archivos_adjuntos: item.archivos_adjuntos ?? ''
        });
      });

      // Auto filtro
      if (data.length > 0) {
        const lastRow = data.length + 1;
        const lastColumn = worksheet.columns.length;
        const lastColumnLetter = String.fromCharCode(64 + lastColumn);
        worksheet.autoFilter = `A1:${lastColumnLetter}${lastRow}`;
      }

      // ESTILO ENCABEZADOS
      worksheet.getRow(1).height = 22;
      worksheet.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFD22730' }
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // NOMBRE DEL ARCHIVO
      let nombreArchivo = `PQRS_EXPORT`;

      if (this.fechaInicioExport && this.fechaFinExport) {
        const inicio = this.fechaInicioExport.replace(/-/g, '');
        const fin = this.fechaFinExport.replace(/-/g, '');
        nombreArchivo += `_${inicio}_${fin}`;
      } else {
        const hoy = new Date().toISOString().split('T')[0].replace(/-/g, '');
        nombreArchivo += `_${hoy}`;
      }

      nombreArchivo += `.xlsx`;

      console.log('💾 Guardando archivo:', nombreArchivo);

      // GENERAR Y DESCARGAR
      workbook.xlsx.writeBuffer().then(buffer => {
        console.log('✅ Buffer generado, tamaño:', buffer.byteLength, 'bytes');

        if (buffer.byteLength === 0) {
          console.error('❌ Buffer vacío!');
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'El archivo generado está vacío'
          });
          return;
        }

        const blob = new Blob([buffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });

        saveAs(blob, nombreArchivo);

        console.log('✅ Archivo descargado exitosamente');

        Swal.fire({
          icon: 'success',
          title: 'Exportación exitosa',
          text: `Se exportaron ${data.length} registros`,
          timer: 3000
        });
      }).catch(error => {
        console.error('❌ Error al generar buffer:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error al generar Excel',
          text: error.message
        });
      });

    } catch (error: any) {
      console.error('❌ Error en generarExcel:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error en generación',
        text: error.message
      });
    }
  }

  // ============================================
  // SECCIÓN 10: MÉTODOS DE VALIDACIÓN Y ESTADO
  // ============================================
  asignacionPendiente(item: any): boolean {
    return item.asignacion_confirmada === null;
  }

  asignacionConfirmada(item: any): boolean {
    return item.asignacion_confirmada === '1';
  }

  asignacionRechazada(item: any): boolean {
    return item.asignacion_confirmada === '0';
  }

  // ============================================
  // SECCIÓN 11: MÉTODOS DE MODALES (ABRIR/CERRAR)
  // ============================================
  // Modal de detalles
  abrirDetalles(id: number): void {
    this.pqrsService.obtenerPqrsPorId(id).subscribe({
      next: (res) => {
        this.pqrsSeleccionado = res;
        this.isModalVisible = true;
      },
      error: (err) => {
        console.error('Error al obtener detalles:', err);
      }
    });
  }

  abrirModalPdf(id: number): void {
    this.pqrsService.obtenerPqrsPorId(id).subscribe({
      next: (res) => {
        this.pqrsSeleccionado = res;
        this.isModalPdfVisible = true;

        this.pqrsService.verificarPdfs(id).subscribe(resp => {
          this.existePdfCliente = resp.cliente;
          this.existePdfInterno = resp.interno;
        });
      },
      error: (err) => {
        console.error('Error al obtener detalles:', err);
      }
    });
  }


  cerrarModalPdf(): void {
    this.isModalPdfVisible = false;
  }


  // En tu HistoricoComponent
  descargarPdfCliente(): void {
    const id = this.pqrsSeleccionado.data.id;

    this.loadingService.show();

    this.pqrsService.descargarPdfCliente(id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Carta_Recepcion_PQRS_${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        this.loadingService.hide();

        Swal.fire({
          icon: 'success',
          title: 'PDF descargado',
          text: 'La carta de recepción se ha descargado correctamente',
          timer: 2000
        });
      },
      error: (err) => {
        this.loadingService.hide();
        console.error('Error al descargar PDF cliente:', err);

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo descargar la carta de recepción. El archivo podría no existir.',
          footer: 'Contacta al administrador si el problema persiste'
        });
      }
    });
  }

  descargarPdfInterno(): void {
    const id = this.pqrsSeleccionado.data.id;

    this.loadingService.show();

    this.pqrsService.descargarPdfInterno(id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Respuesta_PQR_${id}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        this.loadingService.hide();

        Swal.fire({
          icon: 'success',
          title: 'PDF descargado',
          text: 'La carta de respuesta interna se ha descargado correctamente',
          timer: 2000
        });
      },
      error: (err) => {
        this.loadingService.hide();
        console.error('Error al descargar PDF interno:', err);

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo descargar la carta de respuesta interna. El archivo podría no existir.',
          footer: 'Contacta al administrador si el problema persiste'
        });
      }
    });
  }

  closeModal(): void {
    this.isModalVisible = false;
    this.pqrsSeleccionado = null;
  }

  onConfirm(): void {
    this.closeModal();
  }

  // Modal de archivos
  // Reemplaza el método verArchivos actual por este:
  verArchivos(pqrs: any): void {
    // Usar los nuevos arrays del backend
    const archivosCliente = pqrs.data?.archivos_cliente || [];
    const archivosAdjuntos = pqrs.data?.archivos_adjuntos || [];
    const archivos = [...archivosCliente, ...archivosAdjuntos];

    if (archivos.length > 0) {
      this.archivosPQRS = archivos;
      this.archivoActualIndex = 0;
      this.cargarArchivoActual();
      this.isFileModalVisible = true;
    } else {
      Swal.fire({
        icon: 'info',
        title: 'Sin archivos',
        text: 'No hay archivos adjuntos para este PQRS.'
      });
    }
  }

  closeFileModal(): void {
    this.isFileModalVisible = false;
    this.archivosPQRS = [];
    this.archivoActualIndex = 0;
    this.archivoActual = null;
  }

  // ============================================
  // SECCIÓN 12: MÉTODOS DE ARCHIVOS
  // ============================================
  determinarTipoArchivo(nombreArchivo: string): string {
    const extension = nombreArchivo.split('.').pop()?.toLowerCase() || '';
    const imagenes = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'];
    const documentos = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'];

    if (imagenes.includes(extension)) return 'imagen';
    if (documentos.includes(extension)) return 'documento';
    return 'otro';
  }

  cargarArchivoActual(): void {
    if (this.archivosPQRS.length > 0 && this.archivoActualIndex < this.archivosPQRS.length) {
      this.archivoActual = this.archivosPQRS[this.archivoActualIndex];
      const tipo = this.determinarTipoArchivo(this.archivoActual.nombre_archivo);
      this.esImagen = tipo === 'imagen';
      this.esPDF = this.archivoActual.nombre_archivo.toLowerCase().endsWith('.pdf');
    }
  }

  siguienteArchivo(): void {
    if (this.archivosPQRS.length > 0) {
      this.archivoActualIndex = (this.archivoActualIndex + 1) % this.archivosPQRS.length;
      this.cargarArchivoActual();
    }
  }

  anteriorArchivo(): void {
    if (this.archivosPQRS.length > 0) {
      this.archivoActualIndex = (this.archivoActualIndex - 1 + this.archivosPQRS.length) % this.archivosPQRS.length;
      this.cargarArchivoActual();
    }
  }

  obtenerUrlArchivo(ruta: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      this.pqrsService.getFileUrl(ruta)
    );
  }

  descargarArchivo(url: string, nombreArchivo: string): void {
    this.pqrsService.descargarArchivo(url).subscribe({
      next: (blob: Blob) => {
        const urlDescarga = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = urlDescarga;
        a.download = nombreArchivo;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(urlDescarga);
      },
      error: (err) => {
        console.error('Error al descargar archivo:', err);
        window.open(this.pqrsService.getFileUrl(url), '_blank');
      }
    });
  }

  descargarTodosArchivos(): void {
    if (this.archivosPQRS.length === 0) return;

    this.archivosPQRS.forEach((archivo, index) => {
      setTimeout(() => {
        this.descargarArchivo(archivo.ruta_archivo, archivo.nombre_archivo);
      }, index * 100);
    });

    Swal.fire({
      icon: 'success',
      title: 'Descargas iniciadas',
      text: `${this.archivosPQRS.length} archivo(s) se están descargando.`,
      timer: 3000
    });
  }

  truncarNombre(nombre: string, max: number = 20): string {
    if (!nombre) return '';
    return nombre.length > max ? nombre.substring(0, max) + '...' : nombre;
  }
}
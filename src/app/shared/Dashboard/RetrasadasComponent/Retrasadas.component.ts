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

// import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { FileSizePipe } from "../../../pipes/file-size.pipe";

@Component({
  selector: 'app-tablas-general-component',
  imports: [
    CommonModule,
    FormsModule,
    MatPaginatorModule,
    MatTableModule,
    RouterModule,
    ModalsComponent,
    FileSizePipe
  ],
  templateUrl: './Retrasadas.component.html',
})
export class RetrasadasComponent implements OnInit {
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

  imagenPreviewUrl: SafeResourceUrl | null = null;
  isImagePreviewOpen = false;


  // filtros
  searchTerm: string = '';
  filtroEstado: string = '';
  filtroTipo: string = '';

  // pqrs filtrados
  filteredPQRS: any[] = [];
  isModalCorreccionVisible: boolean = false;
  pqrsParaCorregir: any = null;
  observacionCorreccion: string = '';

  // Usuarios y responsables
  usuariosResponsables: any[] = [];
  usuarioSeleccionadoId: string | null = null;
  currentUser: any = null;

  // ============================================
  // SECCIÓN 2: PROPIEDADES DE MODALES
  // ============================================
  // Modal principal
  isModalVisible: boolean = false;
  pqrsSeleccionado: any = null;

  // Modal de asignación
  isModalAsignarVisible: boolean = false;
  pqrsParaAsignar: any = null;

  // Modal de confirmación/rechazo
  isModalOtroVisible: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  esConfirmacion: boolean = true;
  mostrarTextarea: boolean = false;
  textoRespuesta: string = '';
  confirmOtroArea: boolean = false;
  excedeLimiteObservacion: boolean = false;
  // Modal de archivos
  isFileModalVisible: boolean = false;
  archivosPQRS: any[] = [];
  archivoActualIndex: number = 0;
  archivoActual: any = null;
  esImagen: boolean = false;
  esPDF: boolean = false;

  // Modal de observaciones
  isModalObservacionesVisible: boolean = false;
  observacionesData: any;

  excedeLimite: boolean = false;

  archivosConfirmacion: File[] = [];
  archivosPQRSFinalizar: any[] = [];
  isDraggingConfirmacion: boolean = false;
  maxArchivos: number = 3;


  //modal de gerenciia

  isModalFinalizarVisible: boolean = false;
  pqrsParaFinalizar: any = null;
  mensajeFinalizacion: string = '';

  // ============================================
  // SECCIÓN 3: PROPIEDADES DE ESTADO
  // ============================================
  isLoading: boolean = false;

  // ============================================
  // SECCIÓN 4: CONSTRUCTOR Y LIFECYCLE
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
  // SECCIÓN 5: MÉTODOS DE INICIALIZACIÓN
  // ============================================
  private initializeComponent(): void {
    this.currentUser = this.getCurrentUser();

    if (!this.currentUser) {
      Swal.fire('Error', 'Usuario no autenticado', 'error');
      return;
    }

    this.cargarPQRS();
    this.cargarUsuariosResponsables();
  }

  getCurrentUser(): any {
    return JSON.parse(localStorage.getItem('currentUser') || 'null');
  }

  // ============================================
  // SECCIÓN 6: MÉTODOS DE CARGA DE DATOS
  // ============================================
  cargarPQRS(): void {
    this.isLoading = true;
    this.loadingService.show();

    this.pqrsService
      .obtenerPqrsRetrasadas(this.currentUser.id, this.page, this.limit)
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

  cargarUsuariosResponsables(): void {
    this.pqrsService.obtenerUsuarios().subscribe({
      next: (res) => {
        if (res.success) {
          this.usuariosResponsables = res.usuarios;
        }
      },
      error: (err) => console.error(err)
    });
  }

  refreshTabla(): void {
    this.searchTerm = '';
    this.filtroEstado = '';
    this.filtroTipo = '';

    this.cargarPQRS();
  }

  // ============================================
  // SECCIÓN 7: MÉTODOS DE PAGINACIÓN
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


  onDragOverConfirmacion(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingConfirmacion = true;
  }

  onDragLeaveConfirmacion(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingConfirmacion = false;
  }

  onDropConfirmacion(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingConfirmacion = false;

    if (event.dataTransfer?.files) {
      this.agregarArchivosConfirmacion(event.dataTransfer.files);
    }
  }

  onFileSelectedConfirmacion(event: any): void {
    const files: FileList = event.target.files;
    this.agregarArchivosConfirmacion(files);
  }

  agregarArchivosConfirmacion(files: FileList): void {
    const archivosArray = Array.from(files);

    // Verificar límite de archivos
    const espaciosDisponibles = this.maxArchivos - this.archivosConfirmacion.length;
    if (archivosArray.length > espaciosDisponibles) {
      Swal.fire('Atención', `Solo puedes subir máximo ${this.maxArchivos} archivos. Disponibles: ${espaciosDisponibles}`, 'warning');
      archivosArray.splice(espaciosDisponibles);
    }

    // Validar tamaño máximo (10MB por archivo)
    const maxSize = 10 * 1024 * 1024;
    const archivosInvalidos = archivosArray.filter(file => file.size > maxSize);

    if (archivosInvalidos.length > 0) {
      Swal.fire('Error', 'Algunos archivos superan el tamaño máximo de 10MB', 'error');
      return;
    }

    // Validar tipos de archivo
    const tiposPermitidos = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    const archivosTipoInvalido = archivosArray.filter(file => !tiposPermitidos.includes(file.type));

    if (archivosTipoInvalido.length > 0) {
      Swal.fire('Error', 'Algunos archivos tienen formatos no permitidos', 'error');
      return;
    }

    // Agregar archivos válidos
    this.archivosConfirmacion = [...this.archivosConfirmacion, ...archivosArray];
  }

  removerArchivoConfirmacion(index: number): void {
    this.archivosConfirmacion.splice(index, 1);
    this.archivosConfirmacion = [...this.archivosConfirmacion];
  }

  filterPQRS() {
    this.filteredPQRS = this.pqrs.filter(item => {
      const matchesSearch = this.searchTerm
        ? item.id.toString().includes(this.searchTerm) ||
        item.solicitante.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        (item.subtipo && item.subtipo.toLowerCase().includes(this.searchTerm.toLowerCase()))
        : true;

      const matchesEstado = this.filtroEstado ? item.estado.toLowerCase() === this.filtroEstado.toLowerCase() : true;
      const matchesConfirmado = this.filtroEstado ? item.asignacion_confirmada.toLowerCase() === this.filtroEstado.toLowerCase() : true;
      const matchesTipo = this.filtroTipo ? item.tipo.toLowerCase() === this.filtroTipo.toLowerCase() : true;

      return matchesSearch && matchesEstado && matchesTipo;
    });
  }


  exportToExcel() {
    const userId = this.currentUser.id;
    this.pqrsService.descargarExcelPQRS_Usuario(userId).subscribe({
      next: (resp) => {
        if (!resp.ok || !resp.data?.length) {
          Swal.fire({
            icon: 'warning',
            title: 'Sin información',
            text: 'No hay datos asignados que se puedan exportar',
            confirmButtonText: 'Aceptar'
          });
          return;
        }


        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('PQRS', {
          views: [{ state: 'frozen', ySplit: 1 }]
        });

        // TODAS LAS COLUMNAS DEL ENDPOINT
        worksheet.columns = [
          { header: 'CONSECUTIVO', key: 'id', width: 16 },
          { header: 'NOMBRES', key: 'nombres', width: 25 },
          { header: 'APELLIDOS', key: 'apellidos', width: 25 },
          { header: 'CORREO', key: 'correo', width: 32 },
          { header: 'TELEFONO', key: 'telefono', width: 18 },
          { header: 'CIUDAD', key: 'ciudad', width: 18 },
          { header: 'DEPARTAMENTO', key: 'departamento', width: 22 },
          { header: 'DIRECCION', key: 'direccion', width: 40 },
          { header: 'TIPO PQRSF', key: 'tipo_pqrs', width: 20 },
          { header: 'SUBTIPO(DESCRIPCION)', key: 'subtipo', width: 45 },
          { header: 'MOTIVO DE PQRSG', key: 'motivo', width: 45 },
          { header: 'ESTADO ACTUAL', key: 'estado', width: 18 },
          { header: 'F. REGISTRO', key: 'fecha_registro', width: 20 },
          { header: 'AREA RESPONSABLE ASIGNADA', key: 'responsable_actual', width: 31 },
          { header: 'A. CONFIRMADA', key: 'asignacion_confirmada', width: 22 },
          { header: 'F. ASIGNACION', key: 'fecha_validacion_asignacion', width: 26 },
          { header: 'MOTIVO RECHAZO(SI EXISTE MOTIVO)', key: 'motivo_rechazo_asignacion', width: 35 },
          { header: 'F. CONFIRMACION ASIGNACION', key: 'fecha_confirmacion_asignacion', width: 28 },
          { header: 'RESPUESTA AL CLIENTE', key: 'respuesta_cliente', width: 45 },
          { header: 'NOMBRES DE ADJUNTOS', key: 'archivos', width: 50 }
        ];

        // AGREGAR FILAS
        resp.data.forEach((item: any) => {
          worksheet.addRow({
            ...item,
            asignacion_confirmada: item.asignacion_confirmada ?? '',
            fecha_validacion_asignacion: item.fecha_validacion_asignacion ?? '',
            motivo_rechazo_asignacion: item.motivo_rechazo_asignacion ?? '',
            fecha_confirmacion_asignacion: item.fecha_confirmacion_asignacion ?? '',
            respuesta_cliente: item.respuesta_cliente ?? '',
            archivos: item.archivos ?? ''
          });
        });

        worksheet.autoFilter = 'A1:T1';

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

        // 🔹 AJUSTE TEXTO (Motivo / Dirección / Respuesta)
        ['H', 'L', 'S', 'T'].forEach(col => {
          worksheet.getColumn(col).alignment = { wrapText: true, vertical: 'top' };
        });

        // ESTILO FILAS
        worksheet.eachRow((row, rowNumber) => {
          if (rowNumber > 1) {
            row.eachCell(cell => {
              cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
              };
            });
          }
        });

        const hoy = new Date();
        const fechaActual = hoy.toISOString().split('T')[0];
        const nombreArchivo = `PQRS_HISTORICO_${fechaActual}.xlsx`;

        // DESCARGA
        workbook.xlsx.writeBuffer().then(buffer => {
          saveAs(new Blob([buffer]), nombreArchivo);
        });
      },
      error: (err) => {
        console.error('Error exportando Excel', err);
      }
    });
  }


  // ============================================
  // SECCIÓN 8: MÉTODOS DE VALIDACIÓN Y ESTADO
  // ============================================
  puedeAsignar(item: any): boolean {
    if (!this.currentUser) return false;

    const rol = this.currentUser.rol;

    // Solo CONTROL CALIDAD o ADMIN pueden asignar
    if (rol !== 'CONTROL CALIDAD' && rol !== 'ADMIN') {
      return false;
    }

    // Condiciones de estado
    if (item.estado === 'PENDIENTE') {
      return true;
    }

    // Permitir reasignar si está RECHAZADO (asignación no confirmada)
    if (item.estado === 'RECHAZADO' && item.asignacion_confirmada === '0') {
      return true;
    }

    return false;
  }


  puedeConfirmar(item: any): boolean {
    if (!this.currentUser) return false;

    // Gestión Calidad NO confirma
    if (this.currentUser.rol === 'GESTION CALIDAD') {
      return false;
    }

    const estado = item.estado?.trim().toUpperCase();

    return estado === 'EN PROCESO' || estado === 'CORRECCION';
  }

  puedeRechazar(item: any): boolean {
    if (!this.currentUser) return false;

    // Gestión Calidad NO confirma
    if (this.currentUser.rol === 'GESTION CALIDAD') {
      return false;
    }

    const estado = item.estado?.trim().toUpperCase();

    return estado === 'EN PROCESO';
  }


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
  // SECCIÓN 9: MÉTODOS DE MODALES (ABRIR/CERRAR)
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

  closeModal(): void {
    this.isModalVisible = false;
    this.pqrsSeleccionado = null;
  }

  onConfirm(): void {
    this.closeModal();
  }

  // Modal de asignación
  abrirAsignar(id: number): void {
    this.currentUser = this.getCurrentUser();

    this.pqrsService.obtenerPqrsPorId(id).subscribe({
      next: (res) => {
        this.pqrsParaAsignar = res;
        const rolUsuario = this.currentUser?.rol;

        if (rolUsuario === 'GESTION CALIDAD') {
          this.isModalAsignarVisible = true;
        }
      },
      error: (err) => console.error(err)
    });
  }

  cerrarModalAsignar(): void {
    this.isModalAsignarVisible = false;
    this.pqrsParaAsignar = null;
  }

  cerrarModalCorreccion(): void {
    this.isModalCorreccionVisible = false;
    this.pqrsParaCorregir = null;
    this.observacionCorreccion = '';
    this.excedeLimiteObservacion = false;
  }
  enviarCorreccion(): void {
    if (!this.observacionCorreccion.trim()) {
      Swal.fire('Atención', 'Debe ingresar las observaciones de corrección', 'warning');
      return;
    }

    if (this.observacionCorreccion.length > 150) {
      Swal.fire('Atención', 'La observación no puede exceder los 150 caracteres', 'warning');
      return;
    }

    Swal.fire({
      title: '¿Enviar a corrección?',
      text: 'Esta acción cambiará el estado a "CORRECCIÓN" y permitirá que los usuarios corrijan la PQRS',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, enviar a corregir',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isLoading = true;
        this.loadingService.show();

        this.pqrsService.enviarCorreccion(
          this.pqrsParaCorregir.data.id,
          this.observacionCorreccion.trim(),
          this.currentUser.id
        ).subscribe({
          next: (res) => {
            if (res.success) {
              Swal.fire({
                icon: 'success',
                title: '¡Enviada a corrección!',
                text: 'La PQRS ahora está en estado CORRECCIÓN para que el área la corrija'
              });
              this.cerrarModalCorreccion();
              this.cargarPQRS();
            } else {
              Swal.fire('Error', res.message || 'No se pudo enviar a corrección', 'error');
            }
          },
          error: (err) => {
            console.error('Error al enviar a corrección:', err);
            Swal.fire('Error', 'No se pudo procesar la solicitud de corrección', 'error');
          },
          complete: () => {
            this.isLoading = false;
            this.loadingService.hide();
          }
        });
      }
    });
  }
  abrirModalCorreccion(id: number): void {
    this.pqrsService.obtenerPqrsPorId(id).subscribe({
      next: (res) => {
        this.pqrsParaCorregir = res;
        this.observacionCorreccion = '';
        this.isModalCorreccionVisible = true;
      },
      error: (err) => {
        console.error('Error al obtener PQRS:', err);
        Swal.fire('Error', 'No se pudo cargar la información del PQRS', 'error');
      }
    });
  }
  // Modal de confirmación/rechazo
  abrirModalConfirmacionRechazo(pqrsId: number, esConfirmacion: boolean): void {
    this.pqrsService.obtenerPqrsPorId(pqrsId).subscribe({
      next: (res) => {
        this.pqrsParaAsignar = res;
        this.esConfirmacion = esConfirmacion;
        this.textoRespuesta = '';
        this.confirmOtroArea = false;

        if (esConfirmacion) {
          this.modalTitle = 'Confirmación de asignación';
          this.modalMessage = '¿La asignación del PQRS es correcta?';
          this.mostrarTextarea = true;
        } else {
          this.modalTitle = 'Rechazar asignación';
          this.modalMessage = '¿Está seguro de rechazar esta asignación?';
          this.mostrarTextarea = true;
        }

        this.isModalOtroVisible = true;
      },
      error: (err) => {
        console.error('Error al obtener PQRS:', err);
        Swal.fire('Error', 'No se pudo cargar la información del PQRS', 'error');
      }
    });
  }

  abrirOtro(id: number): void {
    const item = this.pqrs.find(p => p.data.id === id);
    if (item) {
      const esConfirmacion = true;
      this.abrirModalConfirmacionRechazo(id, esConfirmacion);
    }
  }

  cerrarModalOtro(): void {
    this.isModalOtroVisible = false;
    this.pqrsParaAsignar = null;
    this.textoRespuesta = '';
    this.confirmOtroArea = false;
    this.esConfirmacion = true;
    this.mostrarTextarea = false;
    this.archivosConfirmacion = [];
    this.isDraggingConfirmacion = false;
  }

  // Modal de observaciones
  verObservaciones(id: number): void {
    this.pqrsService.obtenerObservaciones(id).subscribe({
      next: (res) => {
        if (res.success) {
          this.mostrarModalObservaciones(res);
        } else {
          Swal.fire('Información', res.message, 'info');
        }
      },
      error: (err) => {
        console.error('Error al obtener observaciones:', err);
        Swal.fire('Error', 'No se pudieron cargar las observaciones', 'error');
      }
    });
  }

  mostrarModalObservaciones(data: any): void {
    this.observacionesData = data;
    this.isModalObservacionesVisible = true;
  }

  // Modal de archivos
  verArchivos(pqrs: any): void {
    if (pqrs.data.archivos && pqrs.data.archivos.length > 0) {
      this.archivosPQRS = pqrs.data.archivos;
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

  puedeFinalizar(item: any): boolean {
    if (!this.currentUser) return false;
    const rol = this.currentUser.rol.toUpperCase();
    return (rol === 'GERENCIA' || rol === 'DESARROLLO NEGOCIOS') &&
      item.estado === 'CONFIRMADO';
  }

  // Abrir modal de finalización
  abrirModalFinalizar(id: number): void {
    this.pqrsService.obtenerPqrsPorId(id).subscribe({
      next: (res) => {
        this.pqrsParaFinalizar = res;
        this.mensajeFinalizacion = res.data?.respuesta_cliente || '';
        this.observacionCorreccion = '';
        this.cargarArchivosPQRSFinalizar(); // Cargar archivos
        this.isModalFinalizarVisible = true;
      },
      error: (err) => {
        console.error('Error al obtener PQRS:', err);
        Swal.fire('Error', 'No se pudo cargar la información del PQRS', 'error');
      }
    });
  }

  cargarArchivosPQRSFinalizar(): void {
    if (this.pqrsParaFinalizar?.data?.archivos) {
      this.archivosPQRSFinalizar = this.pqrsParaFinalizar.data.archivos;
    } else {
      this.archivosPQRSFinalizar = [];
    }
  }

  verArchivosFinalizar(): void {
    if (this.pqrsParaFinalizar?.data?.archivos?.length > 0) {
      this.archivosPQRS = this.pqrsParaFinalizar.data.archivos;
      this.archivoActualIndex = 1;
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

  // Cerrar modal de finalización
  cerrarModalFinalizar(): void {
    this.isModalFinalizarVisible = false;
    this.pqrsParaFinalizar = null;
    this.mensajeFinalizacion = '';
    this.observacionCorreccion = '';
  }

  // En tu componente TablasGeneralComponent
  enviarCorregir(): void {
    if (!this.mensajeFinalizacion.trim()) {
      Swal.fire('Atención', 'Debe ingresar las observaciones de corrección', 'warning');
      return;
    }

    Swal.fire({
      title: '¿Enviar a corrección?',
      text: 'Esta acción cambiará el estado a "CORRECCIÓN" y permitirá que los usuarios corrijan la PQRS',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, enviar a corregir',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isLoading = true;
        this.loadingService.show();

        this.pqrsService.enviarCorreccion(
          this.pqrsParaFinalizar.data.id,
          this.observacionCorreccion.trim(),
          this.currentUser.id
        ).subscribe({
          next: (res) => {
            if (res.success) {
              Swal.fire({
                icon: 'success',
                title: '¡Enviada a corrección!',
                text: 'La PQRS ahora está en estado CORRECCIÓN para que el area la corrija'
              });
              this.cerrarModalFinalizar();
              this.cargarPQRS();
            } else {
              Swal.fire('Error', res.message || 'No se pudo enviar a corrección', 'error');
            }
          },
          error: (err) => {
            console.error('Error al enviar a corrección:', err);
            Swal.fire('Error', 'No se pudo procesar la solicitud de corrección', 'error');
          },
          complete: () => {
            this.isLoading = false;
            this.loadingService.hide();
          }
        });
      }
    });
  }

  // Procesar finalización
  puedeCorregir(item: any): boolean {
    if (!this.currentUser) return false;
    const rol = this.currentUser.rol.toUpperCase();
    // Solo Gerencia y Desarrollo Negocios pueden corregir cuando está CONFIRMADO
    return (rol === 'GERENCIA' || rol === 'DESARROLLO NEGOCIOS') &&
      item.estado === 'CONFIRMADO';
  }
  procesarFinalizacion(): void {
    if (!this.mensajeFinalizacion.trim()) {
      Swal.fire('Atención', 'Debe ingresar un mensaje para el cliente', 'warning');
      return;
    }
    this.isLoading = true;
    this.loadingService.show();
    console.log('📤 Datos a enviar:', {
      id_pqrs: this.pqrsParaFinalizar.data.id,
      observacion: this.mensajeFinalizacion.trim(),
      id_usuario: this.currentUser.id
    });

    this.pqrsService.finalizarPqrs(
      this.pqrsParaFinalizar.data.id,
      this.mensajeFinalizacion.trim(),
      this.currentUser.id
    ).subscribe({
      next: (res) => {
        console.log('✅ Respuesta recibida:', res);

        if (res.success) {
          Swal.fire({
            icon: 'success',
            title: '¡Éxito!',
            text: res.message || 'PQRS finalizada y correo enviado',
            confirmButtonColor: '#10b981'
          });
          this.isLoading = false;
          this.loadingService.hide();
          this.cerrarModalFinalizar();
          this.cargarPQRS();
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: res.message || 'No se pudo procesar la finalización'
          });
          this.isLoading = false;
          this.loadingService.hide();
        }
      },
      error: (err) => {
        console.error('❌ Error completo:', err);

        // Mostrar más detalles del error
        let mensajeError = 'No se pudo procesar la finalización';
        if (err.error?.message) {
          mensajeError = err.error.message;
        } else if (err.message) {
          mensajeError = err.message;
        }

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: mensajeError,
          footer: err.status ? `Código de error: ${err.status}` : ''
        });

        this.isLoading = false;
        this.loadingService.hide();
      }
    });
  }

  // ============================================
  // SECCIÓN 10: MÉTODOS DE PROCESAMIENTO
  // ============================================
  asignarPQRS(): void {
    if (!this.usuarioSeleccionadoId) {
      Swal.fire('Atención', 'Selecciona un responsable', 'warning');
      return;
    }

    this.pqrsService
      .asignarResponsable(
        this.pqrsParaAsignar.data.id,
        this.currentUser.id,
        Number(this.usuarioSeleccionadoId)
      )
      .subscribe({
        next: (res) => {
          if (res.success) {
            Swal.fire('Éxito', res.message, 'success');
            this.cerrarModalAsignar();
            this.cargarPQRS();
          } else {
            Swal.fire('Error', res.message, 'error');
          }
        },
        error: () => {
          Swal.fire('Error', 'No se pudo asignar el responsable', 'error');
        }
      });
  }

  validarTexto(): void {
    const limite = this.esConfirmacion ? 1000 : 150;
    this.excedeLimite = this.textoRespuesta.length > limite;
  }

  validarObservacionCorreccion(): void {
    const limite = 150;
    this.excedeLimiteObservacion = this.observacionCorreccion.length > limite;
  }

  procesarConfirmacion(): void {
    if (!this.confirmOtroArea) {
      Swal.fire('Atención', 'Debes confirmar la asignación marcando el check', 'warning');
      return;
    }

    if (this.mostrarTextarea && !this.textoRespuesta.trim()) {
      Swal.fire('Atención', 'Debes ingresar la respuesta para el cliente', 'warning');
      return;
    }

    if (this.archivosConfirmacion.length > 0) {
      const formData = new FormData();
      formData.append('id_pqrs', this.pqrsParaAsignar.data.id.toString());
      formData.append('estado', '1');
      formData.append('observacion', this.textoRespuesta.trim());
      formData.append('id_usuario', this.currentUser.id.toString());
      formData.append('con_archivos', 'true');

      this.archivosConfirmacion.forEach((archivo, index) => {
        formData.append(`archivos[${index}]`, archivo, archivo.name);
      });

      this.pqrsService.confirmarAsignacionArchivos(formData).subscribe({
        next: (res) => {
          if (res.success) {
            Swal.fire('Éxito', res.message, 'success');
            this.cerrarModalOtro();
            this.cargarPQRS();
            this.archivosConfirmacion = [];
          } else {
            Swal.fire('Error', res.message, 'error');
          }
        },
        error: (err) => {
          console.error('Error al confirmar con archivos:', err);
          Swal.fire('Error', 'No se pudo procesar la confirmación con archivos', 'error');
        }
      });
    } else {
      this.pqrsService.confirmarAsignacion(
        this.pqrsParaAsignar.data.id,
        1,
        this.textoRespuesta.trim(),
        this.currentUser.id
      ).subscribe({
        next: (res) => {
          if (res.success) {
            Swal.fire('Éxito', res.message, 'success');
            this.cerrarModalOtro();
            this.cargarPQRS();
          } else {
            Swal.fire('Error', res.message, 'error');
          }
        },
        error: (err) => {
          console.error('Error al confirmar:', err);
          Swal.fire('Error', 'No se pudo procesar la confirmación', 'error');
        }
      });
    }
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

  procesarRechazo(): void {
    if (!this.textoRespuesta.trim()) {
      Swal.fire('Atención', 'Debes ingresar la observación del rechazo', 'warning');
      return;
    }

    this.pqrsService.confirmarAsignacion(
      this.pqrsParaAsignar.data.id,
      0,
      this.textoRespuesta.trim(),
      this.currentUser.id
    ).subscribe({
      next: (res) => {
        if (res.success) {
          Swal.fire('Éxito', res.message, 'success');
          this.cerrarModalOtro();
          this.cargarPQRS();
        } else {
          Swal.fire('Error', res.message, 'error');
        }
      },
      error: (err) => {
        console.error('Error al rechazar:', err);
        Swal.fire('Error', 'No se pudo procesar el rechazo', 'error');
      }
    });
  }

  // ============================================
  // SECCIÓN 11: MÉTODOS DE ARCHIVOS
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

  getIconClass(nombre: string): string {
    const n = nombre?.toLowerCase();

    if (n.endsWith('.pdf')) {
      return 'fas fa-file-pdf text-red-500';
    }

    if (['jpg', 'jpeg', 'png', 'gif'].some(ext => n.endsWith('.' + ext))) {
      return 'fas fa-file-image text-green-500';
    }

    return 'fas fa-file text-gray-500';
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

// formulario.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import Swal from 'sweetalert2';
import { PqrsService } from '../../services/pqrs.service';
import { Ciudad, ColombiaApiService, Departamento } from '../../services/ColombiaApiService.service';
import { SubtipoPQRS, TipoDocumento, TipoPQRS } from '../../interfaces/interfacesForm';
import { FileSizePipe } from '../../pipes/file-size.pipe';
import { LoadingService } from '../../services/loading.service';
import { LoadingComponent } from "../../shared/loading/loading.component";

@Component({
  selector: 'app-pqrs-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule, FileSizePipe, LoadingComponent],
  templateUrl: './formulario.component.html',
})
export class FormularioComponent implements OnInit {
  // === FORMULARIO ===
  pqrsForm!: FormGroup;
  isSubmitting = false;
  isLoading: boolean = false;

  // === DATOS GEOGRÁFICOS ===
  departamentos: Departamento[] = [];

  ciudades: Ciudad[] = [];
  departamentoSeleccionado: number | null = null;
  descripcion: string = '';

  // === CATEGORÍAS PQRS ===
  tiposDocumento: TipoDocumento[] = [];
  tiposPQRS: TipoPQRS[] = [];
  subtiposPQRS: SubtipoPQRS[] = [];

  // === CONTROL DE VISTA ===
  mostrarSubcategoria = false;
  mostrarDescripcionEspecifica = false;
  placeholderDescripcion = 'Describa su solicitud con el mayor detalle posible';

  // === ARCHIVOS ===
  selectedFiles: File[] = [];
  selectedFileNames: string[] = [];
  maxFiles = 3;
  maxFileSize = 5 * 1024 * 1024; // 5MB

  // === PLACEHOLDERS ESPECÍFICOS ===
  private placeholdersPorSubcategoria: Record<string, string> = {
    'Petición Información': '¿Qué información necesita saber? Especifique los detalles.',
    'Petición Documentos': '¿Qué documentos específicos necesita? Indique tipo y propósito.',
    'Petición Consulta': 'Describa su consulta detalladamente.',
    'Queja por atención comercial y/o entregas': 'Describa la situación de atención comercial o problema con entregas.',
    'Queja por trato discriminatorio': 'Describa el incidente de trato discriminatorio.',
    'Queja por incumplimiento de horarios de atención y/o entregas': 'Especifique los horarios incumplidos.',
    'Queja por procesos confusos o mal explicados y/o desinformación': 'Describa los procesos confusos.',
    'Queja por malas condiciones en las instalaciones o servicios': 'Detalle las condiciones inadecuadas.',
    'Queja por uso inadecuado de datos personales': 'Explique el uso inadecuado de sus datos.',
    'Reclamo por facturación incorrecta o cobros indebidos': 'Especifique detalles de facturación incorrecta.',
    'Reclamo por incumplimiento de servicios o productos': 'Describa el incumplimiento.',
    'Reclamo por entrega defectuosa o incompleta': 'Detalle los defectos o faltantes.',
    'Reclamo por afectación de derechos fundamentales': 'Explique cómo se afectaron sus derechos.',
    'Sugerencias para mejorar la atención al cliente': 'Comparta sus sugerencias.',
    'Sugerencias sobre mejoras tecnológicas o digitales': 'Describa sus ideas tecnológicas.',
    'Sugerencia para mejorar la atención a proveedores': 'Comparta sugerencias para proveedores.',
    'Sugerencias sobre infraestructura o instalaciones': 'Describa sugerencias de infraestructura.',
    'Sugerencia en comunicación o divulgación': 'Comparta ideas para mejorar comunicación.',
    'Sugerencia para nuevos servicios o ampliación de los existentes': 'Describa sugerencias para nuevos servicios.',
    'Sugerencias para mejorar la experiencia del usuario': 'Comparta ideas para mejorar experiencia.',
    'Felicitaciones': 'Comparta motivos de felicitación y nombre del colaborador o área.',
  };

  private allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  constructor(
    private fb: FormBuilder,
    private pqrsService: PqrsService,
    private colombiaApi: ColombiaApiService,
    private loadingService: LoadingService
  ) {
    this.initForm();
  }

  ngOnInit() {
    this.cargarDatosIniciales();
    this.configurarSuscripciones();
  }

  // === INICIALIZACIÓN DEL FORMULARIO ===
  private initForm() {
    this.pqrsForm = this.fb.group({
      tipoSolicitud: ['', Validators.required],
      subcategoria: [''],
      nombres: ['', [Validators.required, Validators.minLength(3)]],
      apellidos: ['', [Validators.required, Validators.minLength(3)]],
      tipoDocumento: ['', Validators.required],
      numeroDocumento: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
      correo: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required]],
      departamento: ['', Validators.required],
      ciudad: ['', Validators.required],
      direccion: ['', [Validators.required, Validators.minLength(5)]],
      descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
      archivos: [[]],
    });
  }

  private configurarSuscripciones() {
    this.pqrsForm.get('departamento')?.valueChanges.subscribe((departamentoId) => {
      this.onDepartamentoChange(departamentoId);
    });

    this.pqrsForm.get('tipoSolicitud')?.valueChanges.subscribe((value) => {
      this.onTipoSolicitudChange(value);
    });

    this.pqrsForm.get('subcategoria')?.valueChanges.subscribe((value) => {
      this.onSubcategoriaChange(value);
    });
  }

  // === CARGA DE DATOS ===
  private cargarDatosIniciales() {
    this.isLoading = true;
    this.loadingService.show();
    this.cargarTiposDocumento();
    this.cargarTiposPQRS();
    this.cargarDepartamentos();
    this.isLoading = false;
    this.loadingService.hide();
  }

  private cargarTiposDocumento() {
    this.pqrsService.getTiposDocumento().subscribe({
      next: (response) => {
        if (response.success) {
          this.tiposDocumento = response.tiposDocumento;
        }
      },
      error: () => this.mostrarErrorCargaTipos()
    });
  }

  private cargarTiposPQRS() {
    this.pqrsService.getTiposPQRS().subscribe({
      next: (response) => {
        if (response.success) {
          this.tiposPQRS = response.tipos;
        }
      },
      error: () => this.mostrarErrorCargaTipos()
    });
  }

  private cargarDepartamentos() {
    this.colombiaApi.getDepartamentos().subscribe({
      next: (data) => {
        this.departamentos = data.sort((a, b) => a.name.localeCompare(b.name));
      },
      error: () => this.mostrarErrorLocalizacion()
    });
  }

  private cargarCiudadesPorDepartamento(departamentoId: number) {
    this.colombiaApi.getCiudadesPorDepartamento(departamentoId).subscribe({
      next: (data) => {
        this.ciudades = data.sort((a, b) => a.name.localeCompare(b.name));
      },
      error: () => this.ciudades = []
    });
  }

  private cargarSubcategorias(tipoId: number) {
    this.pqrsService.getSubtiposPQRS(tipoId).subscribe({
      next: (response) => {
        if (response.success) {
          this.subtiposPQRS = response.subtipos;
          this.pqrsForm.get('subcategoria')?.setValue('');
        } else {
          this.subtiposPQRS = [];
        }
      },
      error: () => this.subtiposPQRS = []
    });
  }

  // === MANEJO DE CAMBIOS ===
  onDepartamentoChange(departamentoId: number): void {
    if (departamentoId) {
      this.departamentoSeleccionado = departamentoId;
      this.cargarCiudadesPorDepartamento(departamentoId);
      this.pqrsForm.get('ciudad')?.setValue('');
    } else {
      this.ciudades = [];
      this.departamentoSeleccionado = null;
    }
  }

  onTipoSolicitudChange(tipoId: string): void {
    if (tipoId) {
      this.mostrarSubcategoria = true;
      this.mostrarDescripcionEspecifica = false;
      this.cargarSubcategorias(parseInt(tipoId));
      this.pqrsForm.get('subcategoria')?.setValidators(Validators.required);
      this.placeholderDescripcion = 'Describa su solicitud con el mayor detalle posible';
    } else {
      this.mostrarSubcategoria = false;
      this.mostrarDescripcionEspecifica = false;
      this.subtiposPQRS = [];
      this.pqrsForm.get('subcategoria')?.clearValidators();
      this.placeholderDescripcion = 'Describa su solicitud con el mayor detalle posible';
    }
    this.pqrsForm.get('subcategoria')?.updateValueAndValidity();
  }

  onSubcategoriaChange(subcategoriaId: string): void {
    if (!subcategoriaId) {
      this.mostrarDescripcionEspecifica = false;
      this.placeholderDescripcion = 'Describa su solicitud con el mayor detalle posible';
      return;
    }

    this.mostrarDescripcionEspecifica = true;
    const subcategoriaSeleccionada = this.subtiposPQRS.find(
      (sub) => sub.id.toString() === subcategoriaId
    );

    this.placeholderDescripcion = subcategoriaSeleccionada
      ? this.placeholdersPorSubcategoria[subcategoriaSeleccionada.descripcion] || this.placeholderDescripcion
      : this.placeholderDescripcion;
  }

  // === MANEJO DE ARCHIVOS ===
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const files = Array.from(input.files);

    // Validar cantidad máxima
    if (this.selectedFiles.length + files.length > this.maxFiles) {
      Swal.fire('Límite excedido', `Máximo ${this.maxFiles} archivos permitidos`, 'error');
      return;
    }

    files.forEach(file => {
      // Validar tamaño
      if (file.size > this.maxFileSize) {
        Swal.fire('Archivo muy grande', `"${file.name}" excede 5MB`, 'error');
        return;
      }

      // Validar tipo
      if (!this.allowedTypes.includes(file.type)) {
        Swal.fire('Formato inválido', `"${file.name}" no es PDF, JPG, PNG o DOC`, 'error');
        return;
      }

      // Agregar archivo si pasa validaciones
      this.selectedFiles.push(file);
      this.selectedFileNames.push(file.name);
    });

    // Actualizar formulario
    this.pqrsForm.patchValue({ archivos: this.selectedFiles });

    // Limpiar input para permitir seleccionar más
    input.value = '';
  }

  removeFile(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.selectedFileNames.splice(index, 1);
    this.pqrsForm.patchValue({ archivos: this.selectedFiles });
  }

  // === VALIDACIONES ===
  getErrorMessage(controlName: string): string {
    const control = this.pqrsForm.get(controlName);
    if (!control?.errors || !control.touched) return '';

    const errors = control.errors;
    if (errors['required']) return 'Este campo es obligatorio';
    if (errors['email']) return 'Correo electrónico inválido';
    if (errors['minlength']) return `Mínimo ${errors['minlength'].requiredLength} caracteres`;
    if (errors['maxlength']) return `Máximo ${errors['maxlength'].requiredLength} caracteres`;
    if (errors['pattern'] && controlName === 'numeroDocumento') return 'Solo se permiten dígitos';
    return 'Campo inválido';
  }

  hasError(controlName: string): boolean {
    const control = this.pqrsForm.get(controlName);
    return !!(control && control.invalid && control.touched);
  }

  // === ENVÍO DEL FORMULARIO ===
  async onSubmit(): Promise<void> {
    if (this.pqrsForm.invalid) {
      this.pqrsForm.markAllAsTouched();
      await Swal.fire('Formulario incompleto', 'Complete los campos obligatorios', 'error');
      return;
    }

    const confirmResult = await Swal.fire({
      title: 'Confirmar envío',
      html: `
      <div class="text-left">
        <p class="mb-3">Está a punto de enviar su solicitud PQRSF. Por favor confirme que:</p>
        <ul class="list-disc pl-5 mb-4 text-sm">
          <li>Toda la información proporcionada es verídica</li>
          <li>Los datos personales serán tratados según la política de privacidad</li>
          <li>Recibirá respuesta en un plazo máximo de 15 días hábiles</li>
        </ul>
        <p class="text-amber-600 font-semibold">¿Desea continuar con el envío?</p>
      </div>
    `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#F56C23',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, enviar solicitud',
      cancelButtonText: 'Cancelar',
      width: 500,
      customClass: {
        confirmButton: 'px-5 py-2 rounded-lg',
        cancelButton: 'px-5 py-2 rounded-lg'
      }
    });

    if (!confirmResult.isConfirmed) return;

    // 🔥 LOADING
    this.isLoading = true;
    this.loadingService.show();
    this.isSubmitting = true;

    try {
      const formData: any = { ...this.pqrsForm.value };

      // Departamento
      const depto = this.departamentos.find(d => d.id === Number(formData.departamento));
      if (depto) formData.departamento = depto.name;

      // Archivos
      if (this.selectedFiles.length > 0) {
        formData.archivos = await this.convertirArchivosABase64();
      }

      // ✅ ÚNICO ENVÍO
      this.pqrsService.crearPQRS(formData).subscribe({
        next: (res) => {
          this.loadingService.hide();
          this.isLoading = false;
          this.isSubmitting = false;

          Swal.fire('¡Éxito!', res.message, 'success')
            .then(() => this.resetForm());
        },
        error: (error) => {
          this.loadingService.hide();
          this.isLoading = false;
          this.isSubmitting = false;

          Swal.fire(
            'Error',
            error.error?.message || 'No se pudo enviar la solicitud',
            'error'
          );
        }
      });

    } catch (error) {
      this.loadingService.hide();
      this.isLoading = false;
      this.isSubmitting = false;

      Swal.fire('Error', 'Error inesperado al procesar la solicitud', 'error');
    }
  }


  private async convertirArchivosABase64(): Promise<{ nombre: string; base64: string }[]> {
    const base64Promises = this.selectedFiles.map(file => {
      return new Promise<{ nombre: string; base64: string }>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            nombre: file.name,
            base64: (reader.result as string).split(',')[1],
          });
        };
        reader.readAsDataURL(file);
      });
    });

    return Promise.all(base64Promises);
  }


  private enviarPQRS(payload: any) {
    this.pqrsService.crearPQRS(payload).subscribe({
      next: (res) => {
        Swal.fire('Éxito', res.message, 'success');
        this.resetForm();
      },
      error: () => {
        Swal.fire('Error', 'No se pudo enviar la solicitud', 'error');
        this.isSubmitting = false;
      }
    });
  }

  // === RESET ===
  resetForm(): void {
    this.pqrsForm.reset();
    this.selectedFiles = [];
    this.selectedFileNames = [];
    this.isSubmitting = false;
    this.mostrarSubcategoria = false;
    this.mostrarDescripcionEspecifica = false;
    this.subtiposPQRS = [];
    this.departamentoSeleccionado = null;
    this.ciudades = [];
    this.descripcion = '';
    this.placeholderDescripcion = 'Describa su solicitud con el mayor detalle posible';

    Object.values(this.pqrsForm.controls).forEach((control) => {
      control.markAsUntouched();
      control.markAsPristine();
    });
  }

  // === MANEJO DE ERRORES ===
  private mostrarErrorLocalizacion() {
    Swal.fire({
      title: 'Advertencia',
      text: 'No se pudieron cargar los departamentos. Por favor, seleccione manualmente.',
      icon: 'warning',
      confirmButtonText: 'Entendido'
    });
  }

  private mostrarErrorCargaTipos() {
    Swal.fire({
      title: 'Error de conexión',
      text: 'No se pudieron cargar los tipos de solicitud. Por favor, recargue la página.',
      icon: 'error',
      confirmButtonText: 'Recargar'
    });
  }
}

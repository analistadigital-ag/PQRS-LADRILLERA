import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { ModalsComponent } from '../../modals/modals.component';
import { UsuarioService } from '../../../services/usuario.service';
import Swal from 'sweetalert2';
import { LoadingService } from '../../../services/loading.service';

// Interface para los datos del formulario
interface UsuarioFormData {
  id: number | null;
  nombre: string;
  correo: string;
  contrasena?: string; // Hacerlo opcional
  id_roles: number | null;
  id_area: number | null;
}

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatPaginatorModule,
    MatTableModule,
    ModalsComponent,
  ],
  templateUrl: './Usuarios.component.html',
})
export class UsuariosComponent implements OnInit {

  // ================== DATA ==================
  usuarios: any[] = [];
  roles: any[] = [];
  areas: any[] = [];

  // ================== MODALES ==================
  modalFormularioVisible = false;
  modalEliminarVisible = false;

  usuarioEditando: any = null;
  usuarioEliminar: any = null;

  // ================== FORM ==================
  formUsuario: UsuarioFormData = {
    id: null,
    nombre: '',
    correo: '',
    contrasena: '', // Ahora es opcional
    id_roles: null,
    id_area: null,
  };

  // Para mostrar errores de validación
  formErrors = {
    id: false,
    nombre: false,
    correo: false,
    contrasena: false,
    id_roles: false,
    id_area: false,
  };
  searchTerm: string = '';
  filtroEstado: string = '';
  usuariosOriginal: any[] = [];

  isLoading: boolean = false;

  constructor(
    private usuarioService: UsuarioService,
    private loadingService: LoadingService
  ) { }

  ngOnInit(): void {
    this.cargarUsuarios();
    this.cargarRoles();
    this.cargarAreas();
  }

  refresh(): void {
    this.searchTerm = '';
    this.filtroEstado = '';
    this.usuarios = [...this.usuariosOriginal];
    this.cargarUsuarios();
    this.cargarRoles();
    this.cargarAreas();
  }

  // ================== CARGAS ==================
  cargarUsuarios(): void {
    this.isLoading = true;
    this.loadingService.show();

    this.usuarioService.getUsuarios().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.usuariosOriginal = res.usuarios;
          this.usuarios = [...res.usuarios];
        }
        this.isLoading = false;
        this.loadingService.hide();
      },
      error: () => {
        this.loadingService.hide();
        this.isLoading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Error al cargar usuarios',
          confirmButtonColor: '#2563eb'
        });
      }
    });
  }


  cargarRoles(): void {
    this.usuarioService.getRoles().subscribe({
      next: (res: any) => {
        this.roles = res.roles || [];
      },
      error: () => console.error('Error cargando roles'),
    });
  }

  cargarAreas(): void {
    this.areas = [
      { id: 2, nombre: 'CONTROL CALIDAD' },
      { id: 3, nombre: 'CONTABLE' },
      { id: 4, nombre: 'TAT CÚCUTA' },
      { id: 5, nombre: 'TAT BUCARAMANGA' },
      { id: 6, nombre: 'GERENCIA' },
      { id: 7, nombre: 'DESPACHOS' },
      { id: 8, nombre: 'COMERCIAL' },
      { id: 9, nombre: 'GESTION TI' },
      { id: 10, nombre: 'COMPRAS' },
      { id: 11, nombre: 'MERCADEO' },
      { id: 12, nombre: 'DESARROLLO NEGOCIOS' },
      { id: 13, nombre: 'GESTION CALIDAD' },
    ];
  }

  // ================== VALIDACIÓN ==================
  validarFormulario(): boolean {
    // Limpiar errores anteriores
    this.formErrors = {
      id: false,
      nombre: false,
      correo: false,
      contrasena: false,
      id_roles: false,
      id_area: false,
    };

    let isValid = true;

    // Validar ID
    if (!this.formUsuario.id || this.formUsuario.id <= 0) {
      this.formErrors.id = true;
      isValid = false;
    }

    // Validar Nombre (eliminar espacios en blanco)
    if (!this.formUsuario.nombre || this.formUsuario.nombre.trim() === '') {
      this.formErrors.nombre = true;
      isValid = false;
    }

    if (!this.formUsuario.correo || this.formUsuario.correo.trim() === '') {
      this.formErrors.correo = true;
      isValid = false;
    }
    // Validar Contraseña (solo obligatorio en creación)
    if (!this.usuarioEditando && (!this.formUsuario.contrasena || this.formUsuario.contrasena.trim() === '')) {
      this.formErrors.contrasena = true;
      isValid = false;
    }

    // Validar Rol
    if (!this.formUsuario.id_roles) {
      this.formErrors.id_roles = true;
      isValid = false;
    }

    // Validar Área
    if (!this.formUsuario.id_area) {
      this.formErrors.id_area = true;
      isValid = false;
    }

    return isValid;
  }

  mostrarErroresValidacion(): void {
    const camposFaltantes = [];

    if (this.formErrors.id) camposFaltantes.push('ID');
    if (this.formErrors.nombre) camposFaltantes.push('Nombre');
    if (this.formErrors.correo) camposFaltantes.push('Correo');
    if (this.formErrors.contrasena) camposFaltantes.push('Contraseña');
    if (this.formErrors.id_roles) camposFaltantes.push('Rol');
    if (this.formErrors.id_area) camposFaltantes.push('Área');

    if (camposFaltantes.length > 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        html: `
          <div class="text-left">
            <p class="mb-2">Por favor complete los siguientes campos:</p>
            <ul class="list-disc pl-4">
              ${camposFaltantes.map(campo => `<li>${campo}</li>`).join('')}
            </ul>
            ${!this.usuarioEditando ? '<p class="mt-2 text-sm text-gray-600">Nota: La contraseña es obligatoria al crear un nuevo usuario.</p>' : ''}
          </div>
        `,
        confirmButtonColor: '#2563eb'
      });
    }
  }

  // ================== MODAL FORM ==================
  abrirModalCrear(): void {
    this.usuarioEditando = null;
    this.formUsuario = {
      id: null,
      nombre: '',
      correo: '',
      contrasena: '',
      id_roles: null,
      id_area: null,
    };
    // Limpiar errores
    this.formErrors = {
      id: false,
      nombre: false,
      correo: false,
      contrasena: false,
      id_roles: false,
      id_area: false,
    };
    this.modalFormularioVisible = true;
  }

  abrirModalEditar(usuario: any): void {
    this.usuarioEditando = usuario;
    this.formUsuario = {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      // No establecer contrasena aquí, dejar que el usuario decida si cambiarla
      id_roles: usuario.id_roles,
      id_area: usuario.id_area,
    };
    // Limpiar errores
    this.formErrors = {
      id: false,
      nombre: false,
      correo: false,
      contrasena: false,
      id_roles: false,
      id_area: false,
    };
    this.modalFormularioVisible = true;
  }

  cerrarModalFormulario(): void {
    this.modalFormularioVisible = false;
  }

  filterUsuarios() {

    const term = this.searchTerm.toLowerCase().trim();

    this.usuarios = this.usuariosOriginal.filter(u => {

      // 🔍 Búsqueda por texto
      const matchSearch =
        !term ||
        u.id?.toString().includes(term) ||
        u.nombre?.toLowerCase().includes(term) ||
        u.correo?.toLowerCase().includes(term);

      // 🎛️ Filtro por estado
      const matchEstado =
        !this.filtroEstado ||
        (this.filtroEstado === 'activo' && u.activo == 1) ||
        (this.filtroEstado === 'inactivo' && u.activo == 0);

      return matchSearch && matchEstado;
    });
  }


  guardarUsuario(): void {
    // Validar formulario
    if (!this.validarFormulario()) {
      this.mostrarErroresValidacion();
      return;
    }

    // Limpiar espacios en blanco del nombre
    this.formUsuario.nombre = this.formUsuario.nombre.trim();

    // Crear objeto de datos para enviar
    const usuarioData: any = {
      id: this.formUsuario.id,
      nombre: this.formUsuario.nombre,
      correo: this.formUsuario.correo,
      id_roles: this.formUsuario.id_roles,
      id_area: this.formUsuario.id_area,
    };

    // Manejar la contraseña dependiendo del modo
    if (this.usuarioEditando) {
      // Modo edición: solo enviar contraseña si se proporcionó una nueva
      if (this.formUsuario.contrasena && this.formUsuario.contrasena.trim() !== '') {
        usuarioData.contrasena = this.formUsuario.contrasena.trim();
      }
      // Si no hay contraseña, no incluir el campo
    } else {
      // Modo creación: siempre enviar contraseña (ya validada que no está vacía)
      usuarioData.contrasena = this.formUsuario.contrasena!.trim();
    }

    // Mostrar loading
    this.loadingService.show();

    const request$ = this.usuarioEditando
      ? this.usuarioService.updateUsuario(usuarioData)
      : this.usuarioService.registrarUsuario(usuarioData);

    request$.subscribe({
      next: (res: any) => {
        this.loadingService.hide();
        if (res.success) {
          Swal.fire({
            icon: 'success',
            title: this.usuarioEditando ? 'Usuario actualizado' : 'Usuario creado',
            text: 'La operación se realizó correctamente',
            timer: 1800,
            showConfirmButton: false
          });

          this.cargarUsuarios();
          this.cerrarModalFormulario();
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: res.message || 'No se pudo guardar el usuario',
            confirmButtonColor: '#dc2626'
          });
        }
      },
      error: (error) => {
        console.error('Error al guardar usuario:', error);
        this.loadingService.hide();
        Swal.fire({
          icon: 'error',
          title: 'Error del servidor',
          text: 'Ocurrió un error al procesar la solicitud',
          confirmButtonColor: '#dc2626'
        });
      },
    });
  }

  // ================== MODAL ELIMINAR ==================
  abrirModalEliminar(usuario: any): void {
    this.usuarioEliminar = usuario;
    this.modalEliminarVisible = true;
  }

  cerrarModalEliminar(): void {
    this.modalEliminarVisible = false;
    this.usuarioEliminar = null;
  }

  confirmarEliminar(): void {
    if (!this.usuarioEliminar) return;

    // Mostrar loading
    this.loadingService.show();

    this.usuarioService.deleteUsuario({ id: this.usuarioEliminar.id }).subscribe({
      next: (res: any) => {
        this.loadingService.hide();
        if (res.success) {
          Swal.fire({
            icon: 'success',
            title: 'Usuario eliminado',
            text: 'El usuario ha sido eliminado correctamente',
            timer: 1800,
            showConfirmButton: false
          });
          this.cargarUsuarios();
          this.cerrarModalEliminar();
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: res.message || 'No se pudo eliminar el usuario',
            confirmButtonColor: '#dc2626'
          });
        }
      },
      error: (error) => {
        console.error('Error eliminando usuario:', error);
        this.loadingService.hide();
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Error al eliminar usuario',
          confirmButtonColor: '#dc2626'
        });
      },
    });
  }


  cerrarSesionUsuario(usuario: any) {
    Swal.fire({
      title: `Cerrar sesión de ${usuario.nombre}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#dc2626',
      confirmButtonText: 'Sí, cerrar sesión',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.loadingService.show();
        this.usuarioService.limpiarSesionUsuario(usuario.id).subscribe({
          next: (res: any) => {
            this.loadingService.hide();
            if (res.success) {
              Swal.fire({
                icon: 'success',
                title: 'Sesión cerrada',
                text: `Sesión de ${usuario.nombre} eliminada correctamente`,
                timer: 1500,
                showConfirmButton: false
              });
              this.cargarUsuarios(); // Actualiza tabla/estado
            } else {
              Swal.fire({
                icon: 'error',
                title: 'Error',
                text: res.message || 'No se pudo cerrar la sesión',
                confirmButtonColor: '#dc2626'
              });
            }
          },
          error: () => {
            this.loadingService.hide();
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: 'No se pudo cerrar la sesión',
              confirmButtonColor: '#dc2626'
            });
          }
        });
      }
    });
  }

}
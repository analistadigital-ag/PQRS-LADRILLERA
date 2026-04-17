import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterModule } from '@angular/router';
import { LoadingComponent } from '../loading/loading.component';
import { ModalsComponent } from '../modals/modals.component';
import Swal from 'sweetalert2';
import { UsuarioService } from '../../services/usuario.service';
import { catchError, throwError } from 'rxjs';

type MotivoCierre = 'INACTIVIDAD' | 'ADMIN';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LoadingComponent,
    RouterLink,
    RouterLinkActive,
    ModalsComponent,
  ],
  templateUrl: './layout.component.html',
})
export class LayoutComponent implements OnInit {

  sidebarOpen = false;
  isUserMenuOpen = false;
  cerrandoSesion = false;

  menu1Open = false;
  menu2Open = false;
  isModalVisible: boolean = false;

  isLoading = false;
  currentUser: any = null;

  // * CONTROL DE INACTIVIDAD
  inactividadTimer: any;
  alertaActiva = false;
  alertaInterval: any;
  tiempoInactividad = 20 * 60 * 1000; // 20 minutos
  //tiempoInactividad = 30 * 1000; // 30 segundos para pruebas
  tiempoAlerta = 10 * 1000; // alerta 10 segundos antes de cerrar

  // Los permisos vienen de la BD vía login — no hay arrays hardcodeados aquí

  constructor(
    private router: Router,
    private usuarioService: UsuarioService
  ) {
  }

  ngOnInit(): void {
    this.loadUserData();
    this.startActivityReporting();
    this.iniciarDeteccionInactividad();
  }

  private loadUserData() {
    const userData = localStorage.getItem('currentUser');
    if (userData) {
      try {
        this.currentUser = JSON.parse(userData);

        // Verificar si el token existe
        if (!this.currentUser?.token) {
          console.warn('No token found in user data');
          this.router.navigate(['/login']);
          return;
        }
        // console.log('Usuario cargado desde localStorage:', this.currentUser);
      } catch (e) {
        console.error('Error parsing user data:', e);
        this.router.navigate(['/login']);
      }
    } else {
      console.warn('No user data found in localStorage');
      this.router.navigate(['/login']);
    }
  }

  iniciarDeteccionInactividad() {
    this.reiniciarTemporizador();
    document.addEventListener('mousemove', () => this.reiniciarTemporizador());
    document.addEventListener('keydown', () => this.reiniciarTemporizador());
  }

  // * REINICIAR TEMPORIZADOR DE INACTIVIDAD
  @HostListener('document:mousemove')
  @HostListener('document:keydown')
  @HostListener('document:touchstart')
  @HostListener('document:touchmove')
  @HostListener('document:touchend')
  @HostListener('document:scroll')


  reiniciarTemporizador() {
    if (this.alertaActiva) this.cancelarAlerta();

    clearTimeout(this.inactividadTimer);
    this.inactividadTimer = setTimeout(() => {
      this.mostrarAlertaInactividad();
    }, this.tiempoInactividad - this.tiempoAlerta);
  }

  // * MOSTRAR ALERTA DE INACTIVIDAD CON SWEETALERT
  mostrarAlertaInactividad() {
    this.alertaActiva = true;
    let segundosRestantes = this.tiempoAlerta / 1000;

    Swal.fire({
      title: 'Sesión inactiva',
      html: `Por inactividad, la sesión se cerrará en <strong><span id="countdown">${segundosRestantes}</span></strong> segundos.`,
      showConfirmButton: false,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => {
        const countdownEl = Swal.getHtmlContainer()?.querySelector(
          '#countdown'
        ) as HTMLElement;

        this.alertaInterval = setInterval(() => {
          segundosRestantes--;
          if (countdownEl)
            countdownEl.textContent = segundosRestantes.toString();

          if (segundosRestantes <= 0) {
            clearInterval(this.alertaInterval);
            this.cerrarSesionPorInactividad();
          }
        }, 1000);
      },
    });
  }

  // * CANCELAR ALERTA DE INACTIVIDAD
  cancelarAlerta() {
    this.alertaActiva = false;
    clearInterval(this.alertaInterval);
    Swal.close();
    this.reiniciarTemporizador();
  }

  private startActivityReporting() {
    setInterval(() => {
      const userData = JSON.parse(localStorage.getItem('currentUser') || '{}');
      if (!userData?.token || this.cerrandoSesion) return;

      this.usuarioService.reportarActividad(userData.token).pipe(
        catchError(error => {
          if (error.status === 401 || error.status === 403) {
            this.cerrarSesionAdmin();
          }
          return throwError(() => error);
        })
      ).subscribe();
    }, 30000);
  }


  cerrarSesionAdmin() {
    if (this.cerrandoSesion) return;
    this.cerrandoSesion = true;

    Swal.fire({
      title: 'Sesión finalizada',
      text: 'Tu sesión fue cerrada por un administrador.',
      icon: 'warning',
      confirmButtonText: 'Aceptar',
      allowOutsideClick: false,
    }).then(() => {
      localStorage.removeItem('currentUser');
      localStorage.removeItem('token');
      this.router.navigate(['/login']);
    });
  }


  cerrarSesionPorInactividad() {
    if (this.cerrandoSesion) return;
    this.cerrandoSesion = true;

    const userData = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const token = userData.token;

    Swal.fire({
      title: 'Sesión finalizada',
      text: 'Tu sesión se ha cerrado automáticamente por inactividad.',
      icon: 'info',
      confirmButtonText: 'Aceptar',
      allowOutsideClick: false,
    }).then(() => {

      // 🔹 Avisamos al backend SOLO como notificación
      if (token) {
        this.usuarioService.cerrarSesion({
          token,
          motivo: 'INACTIVIDAD'
        }).subscribe({ error: () => { } });
      }

      localStorage.removeItem('currentUser');
      localStorage.removeItem('token');
      this.router.navigate(['/login']);
    });
  }


  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {

    const target = event.target as HTMLElement;
    if (!target.closest('.user-menu-btn') && !target.closest('.user-menu')) {
      this.isUserMenuOpen = false;
    }

  }

  puedeVerEstadisticas(): boolean {
    return !!this.currentUser?.permisos?.['ver_estadisticas'];
  }

  puedeVerUsuarios(): boolean {
    return !!this.currentUser?.permisos?.['ver_usuarios'];
  }


  goToWhatsapp() {
    window.open('https://chat.whatsapp.com/IlbzdFIxjcKC1m78xr8X3Z?mode=hqrt2');
  }

  openHelpLink(): void {

    Swal.fire({
      title: '¡Pronto estará disponible! 😊',
      text: 'Estamos trabajando en los manuales. Por ahora, si tienes alguna duda, puedes escribirnos por el grupo de WhatsApp.',
      icon: 'info',
      confirmButtonText: 'Perfecto',
    });
    // const link = 'https://drive.google.com/drive/folders/1zBskNU7pT80ltlIDs8ELe889S0ll4Nnc?usp=sharing';
    // window.open(link, '_blank');
  }

  openModal() {
    this.isModalVisible = true;
  }

  onConfirm() {
    this.closeModal();
  }
  closeModal() {
    this.isModalVisible = false;
  }

  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
  }

  toggleUser() {
    this.isUserMenuOpen = !this.isUserMenuOpen;
  }

  closeUserMenu() {
    this.isUserMenuOpen = false;
  }

  cerrarSesion() {
    const token = localStorage.getItem('token');

    Swal.fire({
      title: 'Cerrar sesión',
      text: '¿Estás seguro de que quieres cerrar sesión?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.usuarioService.cerrarSesion({ token }).subscribe({
          next: (res) => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('token');
            this.currentUser = null; // <-- Resetear el usuario actual
            this.router.navigate(['/login']);
          },
          error: (err) => {
            console.error(err);
            // Cerramos sesión localmente aunque falle el servidor
            localStorage.removeItem('currentUser');
            localStorage.removeItem('token');
            this.currentUser = null; // <-- Resetear el usuario actual
            this.router.navigate(['/login']);
          },
        });
      }
    });
  }

  toggleSubMenu(menu: string) {
    if (menu === 'menu1') {
      this.menu1Open = !this.menu1Open;
      this.menu2Open = false;
    }

    if (menu === 'menu2') {
      this.menu2Open = !this.menu2Open;
      this.menu1Open = false;
    }
  }

  getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser') || 'null');
  }


}
// import { CommonModule } from '@angular/common';
// import { Component, OnInit } from '@angular/core';
// import { Router, RouterModule } from '@angular/router';
// import { FormsModule } from '@angular/forms';
// import Swal from 'sweetalert2';
// import { UsuarioService } from '../../services/usuario.service';
// import { LoadingService } from '../../services/loading.service';
// import { DisableOnLoadingDirective } from '../../directives/disable-on-loading.directive';

// @Component({
//   selector: 'app-login',
//   imports: [RouterModule, CommonModule, FormsModule, DisableOnLoadingDirective],
//   styleUrls: ['./loginanimation.component.css'],
//   templateUrl: './login.component.html',
// })
// export default class LoginComponent implements OnInit {
//   codigo_usuario: string = '';
//   contrasena: string = '';
//   mostrarContrasena: boolean = false;

//   riceGrains: Array<{ width: number, height: number, left: number, delay: number, duration: number, rotate: number }> = [];

//   constructor(
//     private router: Router,
//     private usuarioService: UsuarioService,
//     public loadingService: LoadingService,
//   ) { }

//   ngOnInit() {
//     this.generarLadrillos(30);
//   }

//   generarLadrillos(count: number) {
//   this.riceGrains = [];
//   for (let i = 0; i < count; i++) {
//     const height   = Math.random() * 12 + 12;                    // 12–24px
//     const width    = height * (3.2 + Math.random() * 1.2);       // relación ~3.2:1 a 4.4:1
//     const left     = Math.random() * 100;
//     const delay    = Math.random() * 18;
//     const duration = Math.random() * 18 + 16;
//     const rotate   = Math.random() * 10 - 5;                     // ±5° máximo, casi horizontal

//     this.riceGrains.push({ width, height, left, delay, duration, rotate });
//   }
// }

import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { UsuarioService } from '../../services/usuario.service';
import { LoadingService } from '../../services/loading.service';
import { DisableOnLoadingDirective } from '../../directives/disable-on-loading.directive';

@Component({
  selector: 'app-login',
  imports: [RouterModule, CommonModule, FormsModule, DisableOnLoadingDirective],
  styleUrls: ['./loginanimation.component.css'],
  templateUrl: './login.component.html',
})
export default class LoginComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('brickCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  codigo_usuario = '';
  contrasena = '';
  mostrarContrasena = false;

  private ctx!: CanvasRenderingContext2D;
  private animId!: number;
  private offset = 0;
  private last = 0;
  private bricks: Array<{ x: number; y: number; color: string; light: string }> = [];

  private readonly COLORS = ['#C4622A', '#A84820', '#D97040', '#B85530', '#bb5b0d', '#D94625'];
  private readonly MORTAR_W = 4;
  private readonly SPEED = 0.18;
  private BW = 72;
  private BH = 28;
  private W = 0;
  private H = 0;
  private ROWS = 0;
  private COLS = 0;

  constructor(
    private router: Router,
    private usuarioService: UsuarioService,
    public loadingService: LoadingService,
  ) { }

  ngOnInit() { }

  ngAfterViewInit() {
    this.setup();
    window.addEventListener('resize', () => this.setup());
    this.animId = requestAnimationFrame(ts => this.loop(ts));
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', () => this.setup());
  }

  private setup() {
    const canvas = this.canvasRef.nativeElement;
    const dpr = window.devicePixelRatio || 1;
    this.W = canvas.offsetWidth;
    this.H = canvas.offsetHeight;
    canvas.width = this.W * dpr;
    canvas.height = this.H * dpr;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.scale(dpr, dpr);
    this.ROWS = Math.ceil(this.H / (this.BH + this.MORTAR_W)) + 3;
    this.COLS = Math.ceil(this.W / (this.BW + this.MORTAR_W)) + 2;
    this.buildBricks();
  }

  private buildBricks() {
    this.bricks = [];
    const totalCols = this.COLS * 2; // doble de columnas

    for (let r = 0; r < this.ROWS; r++) {
      // apareo horizontal: filas alternas desplazadas medio ladrillo en X
      const rowShift = r % 2 === 0 ? 0 : (this.BW + this.MORTAR_W) / 2;
      for (let c = 0; c < totalCols + 1; c++) {
        this.bricks.push({
          x: c * (this.BW + this.MORTAR_W) - rowShift,
          y: r * (this.BH + this.MORTAR_W),
          color: this.COLORS[Math.floor(Math.random() * this.COLORS.length)],
          light: `rgba(255,255,255,${(Math.random() * 0.06 + 0.03).toFixed(2)})`,
        });
      }
    }
  }

  private drawBrick(x: number, y: number, color: string, light: string) {
    const { BW: w, BH: h } = this;
    const bevel = 3;
    const ctx = this.ctx;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + bevel, y, w - bevel * 2, bevel);

    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, y + bevel, bevel, h - bevel * 2);

    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.fillRect(x + bevel, y + h - bevel, w - bevel * 2, bevel);

    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(x + w - bevel, y + bevel, bevel, h - bevel * 2);

    ctx.fillStyle = light;
    ctx.fillRect(x + bevel, y + bevel, w - bevel * 2, h - bevel * 2);
  }

  private loop(ts: number) {
  const dt = this.last ? ts - this.last : 16.67;
  this.last = ts;

  this.offset += this.SPEED * (dt / 16.67);

  // reset invisible: la segunda mitad es igual a la primera en apareo
  const halfW = this.COLS * (this.BW + this.MORTAR_W);
  if (this.offset >= halfW) this.offset -= halfW;

  this.ctx.clearRect(0, 0, this.W, this.H);
  this.ctx.fillStyle = 'rgba(180,168,155,0.28)';
  this.ctx.fillRect(0, 0, this.W, this.H);

  this.bricks.forEach(b => {
    const drawX = b.x - this.offset; // resta = fluye de izquierda a derecha
    if (drawX > -this.BW - 10 && drawX < this.W + this.BW) {
      this.drawBrick(drawX, b.y, b.color, b.light);
    }
  });

  this.animId = requestAnimationFrame(ts => this.loop(ts));
}

  iniciarSesion() {
    if (!this.codigo_usuario || !this.contrasena) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Por favor complete todos los campos antes de continuar.',
        confirmButtonColor: '#3085d6',
      });
      return;
    }

    this.loadingService.show();

    this.usuarioService
      .inicioSesion({
        codigo_usuario: this.codigo_usuario,
        contrasena: this.contrasena,
      })
      .subscribe({
        next: (response) => {
          if (response.success) {

            this.loadingService.hide();
            localStorage.setItem('currentUser', JSON.stringify(response.user));
            localStorage.setItem('token', response.user.token);

            const rol = response.user.rol?.toUpperCase().trim();
            Swal.fire({
              icon: 'success',
              title: 'Bienvenido',
              text: `Hola ${response.user.nombre}, inicio de sesión exitoso.`,
              showConfirmButton: false,
              timer: 1000,
              willClose: () => {
                switch (rol) {
                  case 'ADMIN':
                    this.router.navigate(['/layout/tablas-general']);
                    break;
                  case 'COSTOS':
                    this.router.navigate(['/layout/tablas-general']);
                    break;
                  default:
                    this.router.navigate(['/layout/tablas-general']);
                    break;
                }
              }
            });
          } else {
            Swal.fire({
              icon: 'error',
              title: 'Error de inicio de sesión',
              text: response.message || 'Ocurrió un error inesperado.',
              confirmButtonColor: '#d33',
            });
          }
        },
        error: (err) => {

          this.loadingService.hide();
          console.error('Error recibido:', err);
          const backendMessage =
            err?.error?.message || err?.message || 'Error desconocido';

          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: backendMessage,
            confirmButtonColor: '#d33',
          });
        },
      });
  }

}

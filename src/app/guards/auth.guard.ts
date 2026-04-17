import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CanActivateChild } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild {
  constructor(private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    return this.verificarAcceso(route);
  }

  canActivateChild(childRoute: ActivatedRouteSnapshot): boolean {
    return this.verificarAcceso(childRoute);
  }

  verificarAcceso(route: ActivatedRouteSnapshot): boolean {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      this.router.navigate(['login']);
      return false;
    }

    const user = JSON.parse(userStr);
    if (!user?.token) {
      this.router.navigate(['login']);
      return false;
    }

    // Verificación por clave de permiso (viene de la BD vía login)
    const permiso: string | undefined = route.data['permiso'];
    if (permiso && !user.permisos?.[permiso]) {
      Swal.fire('Acceso denegado', 'No tienes los permisos necesarios.', 'error');
      this.router.navigate(['/layout/tablas-general']);
      return false;
    }

    return true;
  }
}


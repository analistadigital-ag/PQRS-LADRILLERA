import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
@Injectable({ providedIn: 'root' })
export class LoginGuard implements CanActivate {
  canActivate(): boolean {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      const user = JSON.parse(userStr);
      const rol = user.rol?.toUpperCase().trim();
      switch (rol) {
        case 'CONTROL CALIDAD':
          this.router.navigate(['/layout/estadisticas']);
          break;
        default:
          this.router.navigate(['/layout/tablas-general']);
          break;
      }
      return false;
    }
    return true;
  }
  constructor(private router: Router) { }
}

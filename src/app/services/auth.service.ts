import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private _usuario: any;

  constructor(private http: HttpClient) {
    this.loadUserFromStorage();
  }

  private loadUserFromStorage() {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      try {
        this._usuario = JSON.parse(userStr);
        // console.log('Usuario cargado desde localStorage:', this._usuario);
      } catch (e) {
        console.error('Error parsing user data:', e);
        this.logout();
      }
    }
  }

  get usuario() {
    return this._usuario;
  }

  get rol() {
    return this._usuario?.rol;
  }

  get token() {
    return this._usuario?.token;
  }

  get permisos(): Record<string, boolean> {
    return this._usuario?.permisos ?? {};
  }

  tienePermiso(permiso: string): boolean {
    return !!this.permisos[permiso];
  }

  isLoggedIn(): boolean {
    return !!this._usuario?.token;
  }

  // Guardar usuario después del login
  setUser(userData: any) {
    this._usuario = userData;
    localStorage.setItem('currentUser', JSON.stringify(userData));
    // console.log('Usuario guardado en localStorage');
  }

  logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    this._usuario = null;
    // console.log('Usuario eliminado de localStorage');
  }

  // Verificar si el token está próximo a expirar
  isTokenExpiringSoon(): boolean {
    if (!this._usuario?.tokenExpiry) return true;

    const expiryTime = new Date(this._usuario.tokenExpiry).getTime();
    const currentTime = new Date().getTime();
    const bufferTime = 5 * 60 * 1000; // 5 minutos antes

    return (expiryTime - currentTime) < bufferTime;
  }
}
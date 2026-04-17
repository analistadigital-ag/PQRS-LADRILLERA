import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError } from 'rxjs';
import { environment } from '../env/enviroment';

@Injectable({
  providedIn: 'root',
})
export class UsuarioService {

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  inicioSesion(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}usuario/login.php`, data);
  }

  cerrarSesion(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}usuario/logout.php`, data);
  }

  limpiarSesionUsuario(id: number): Observable<any> {
    return this.http.post(`${this.apiUrl}usuario/limpiar_sesion.php`, { id });
  }


  registrarUsuario(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}usuario/crear.php`, data);
  }

  getRoles(): Observable<any> {
    return this.http.get(`${this.apiUrl}usuario/roles.php`);
  }

  getUsuarios(): Observable<any> {
    return this.http.get(`${this.apiUrl}usuario/listar.php`);
  }

  updateUsuario(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}usuario/actualizar.php`, data);
  }

  deleteUsuario(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}usuario/eliminar.php`, data);
  }

  renovarToken(): Observable<any> {
    const userStr = localStorage.getItem('currentUser');
    const user = userStr ? JSON.parse(userStr) : null;
    const token = user?.token;

    if (!token) {
      return throwError(() => new Error('No token available'));
    }

    return this.http.post(`${this.apiUrl}/renovar-token`, { token }).pipe(
      tap((response: any) => {
        if (response.success && response.newToken) {
          // Actualizar el token en localStorage
          user.token = response.newToken;
          localStorage.setItem('currentUser', JSON.stringify(user));
        }
      })
    );
  }
  reportarActividad(token: string) {
    return this.http.post(`${this.apiUrl}usuario/actividad.php`, { token });
  }
}

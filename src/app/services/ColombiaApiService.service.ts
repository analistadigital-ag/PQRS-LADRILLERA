// services/colombia-api.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Departamento {
  id: number;
  name: string;
}

export interface Ciudad {
  id: number;
  name: string;
  departmentId: number;
}

@Injectable({
  providedIn: 'root'
})
export class ColombiaApiService {
  private apiUrl = 'https://api-colombia.com/api/v1';

  constructor(private http: HttpClient) {}

  getDepartamentos(): Observable<Departamento[]> {
    return this.http.get<Departamento[]>(`${this.apiUrl}/Department`);
  }

  getCiudadesPorDepartamento(departamentoId: number): Observable<Ciudad[]> {
    return this.http.get<Ciudad[]>(`${this.apiUrl}/Department/${departamentoId}/cities`);
  }

  // Alternativa: Municipios en lugar de ciudades
  getMunicipiosPorDepartamento(departamentoId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/Department/${departamentoId}/municipalities`);
  }
}
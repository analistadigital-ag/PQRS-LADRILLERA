import { Routes } from '@angular/router';
import { LayoutComponent } from './shared/Layout/Layout.component';
import { TablasGeneralComponent } from './shared/Dashboard/TablasGeneralComponent/TablasGeneral.component';
import LoginComponent from './pages/login/login.component';
import { FormularioComponent } from './pages/formulario/formulario.component';
import { AuthGuard } from './guards/auth.guard';
import { LoginGuard } from './guards/login.guard';
import { EstadisticasComponent } from './shared/Dashboard/Estadisticas/estadisticas.component';
import { HistoricoComponent } from './shared/Dashboard/Historico/Historico.component';
import { UsuariosComponent } from './shared/Dashboard/Usuarios/Usuarios.component';
import { RetrasadasComponent } from './shared/Dashboard/RetrasadasComponent/Retrasadas.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'form',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [LoginGuard],
  },
  {
    path: 'form',
    component: FormularioComponent,
  },
  {
    path: 'layout',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    children: [
      {
        path: '',
        redirectTo: 'tablas-general',
        pathMatch: 'full',
      },
      {
        path: 'tablas-retrasadas',
        component: RetrasadasComponent,
      },
      {
        path: 'tablas-general',
        component: TablasGeneralComponent,
      },
      {
        path: 'estadisticas',
        component: EstadisticasComponent,
        data: { permiso: 'ver_estadisticas' }
      },
      {
        path: 'historico',
        component: HistoricoComponent,
        data: { permiso: 'ver_estadisticas' }
      },
      {
        path: 'usuarios',
        component: UsuariosComponent,
        data: { permiso: 'ver_usuarios' }
      }
    ],
  },
];

import { Routes } from '@angular/router';
import { Acceuil } from './composants/acceuil/acceuil';
import { Login } from './composants/login/login';
import { EspaceDRH } from './composants/portailDRH/espace-drh/espace-drh';
import { EspaceEmploye } from './composants/portailEmploye/espace-employe/espace-employe';
import { authGuard } from './guards/auth.guard';
import { employeGuard } from './guards/employe.guard';
import { drhGuard } from './guards/drh.guard';

export const routes: Routes = [
  { path: 'acceuil', component: Acceuil },
  { path: 'login', component: Login },
  { path: 'espace-drh', component: EspaceDRH, canActivate: [drhGuard] },
  { path: 'espace-employe', component: EspaceEmploye, canActivate: [employeGuard] },
  { path: '', redirectTo: 'acceuil', pathMatch: 'full' }
];

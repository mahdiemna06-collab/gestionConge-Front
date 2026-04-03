import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { LoginService } from '../services/login-service';

export const employeGuard = () => {
  const loginService = inject(LoginService);
  const router = inject(Router);

  if (loginService.isAuthenticated()) {
    const userRole = loginService.getUserRole();
    if (userRole === 'EMPLOYE' || userRole === 'DRH') {
      return true;
    } else {
      router.navigate(['/login']);
      return false;
    }
  } else {
    router.navigate(['/login']);
    return false;
  }
};
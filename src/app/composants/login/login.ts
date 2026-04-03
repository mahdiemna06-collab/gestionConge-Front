import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, interval, Subscription } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { LoginService, Employe } from '../../services/login-service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login implements OnInit, OnDestroy {
  form!: FormGroup;
  showPassword = false;
  showErrors = false;
  isLoading = false;
  isBlocked = false;
  alertMessage = '';
  alertType: 'error' | 'warning' = 'error';
  remainingTime = 30;

  private failedAttempts = 0;
  private readonly MAX_ATTEMPTS = 3;
  private readonly BLOCK_DURATION = 30; // seconds
  private destroy$ = new Subject<void>();
  private blockTimer?: Subscription;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private loginService: LoginService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadBlockStatus();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.blockTimer) {
      this.blockTimer.unsubscribe();
    }
  }

  private initializeForm(): void {
    this.form = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
    });
  }

  private loadBlockStatus(): void {
    const blockData = localStorage.getItem('loginBlock');
    if (blockData) {
      const { expiresAt } = JSON.parse(blockData);
      const now = Date.now();
      if (now < expiresAt) {
        this.isBlocked = true;
        this.remainingTime = Math.ceil((expiresAt - now) / 1000);
        this.startBlockTimer();
      } else {
        localStorage.removeItem('loginBlock');
        this.failedAttempts = 0;
      }
    }
  }

  private startBlockTimer(): void {
    this.blockTimer = interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.remainingTime--;
        if (this.remainingTime <= 0) {
          this.unblockInterface();
          this.blockTimer?.unsubscribe();
        }
      });
  }

  private unblockInterface(): void {
    this.isBlocked = false;
    this.failedAttempts = 0;
    this.alertMessage = '';
    localStorage.removeItem('loginBlock');
    this.enableFormControls();
  }

  onSubmit(): void {
    this.showErrors = true;

    if (this.form.invalid) {
      this.alertMessage = 'Veuillez remplir tous les champs correctement';
      this.alertType = 'error';
      return;
    }

    this.isLoading = true;
    this.disableFormControls();
    const { username, password } = this.form.value;

    this.loginService.login(username, password).subscribe({
      next: (user) => {
        this.isLoading = false;
        this.enableFormControls();
        if (user) {
          this.alertMessage = '';
          this.showErrors = false;
          this.failedAttempts = 0;
          localStorage.removeItem('loginBlock');

          // Navigate based on user role
          if (user.role === 'DIRECTEUR_RH') {
            this.router.navigate(['/espace-drh']).catch((err) => {
              console.error('Navigation error:', err);
              this.router.navigate(['/']);
            });
          } else if (user.role === 'EMPLOYE') {
            this.router.navigate(['/espace-employe']).catch((err) => {
              console.error('Navigation error:', err);
              this.router.navigate(['/']);
            });
          }
        } else {
          this.failedAttempts++;
          if (this.failedAttempts < this.MAX_ATTEMPTS) {
            const remaining = this.MAX_ATTEMPTS - this.failedAttempts;
            this.alertMessage = `Identifiants invalides. ${remaining} tentative(s) restante(s)`;
            this.alertType = 'warning';
          } else {
            this.blockInterface();
          }
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.enableFormControls();
        console.error('Login error:', error);
        this.alertMessage = 'Erreur de connexion. Veuillez réessayer.';
        this.alertType = 'error';
      }
    });
  }

  private disableFormControls(): void {
    this.form.get('username')?.disable();
    this.form.get('password')?.disable();
  }

  private enableFormControls(): void {
    this.form.get('username')?.enable();
    this.form.get('password')?.enable();
  }

  private blockInterface(): void {
    this.isBlocked = true;
    this.isLoading = false;
    this.alertMessage = '3 tentatives échouées. Interface bloquée pour 30 secondes.';
    this.alertType = 'error';
    this.remainingTime = this.BLOCK_DURATION;

    // Store block in localStorage
    const expiresAt = Date.now() + this.BLOCK_DURATION * 1000;
    localStorage.setItem('loginBlock', JSON.stringify({ expiresAt }));

    // Show alert
    alert('❌ Accès bloqué!\n\nTrop de tentatives échouées.\n\nVeuillez réessayer dans 30 secondes.');

    // Disable form
    this.disableFormControls();

    // Start countdown
    this.startBlockTimer();
  }

  goBack(): void {
    this.router.navigate(['/']).catch((err) => {
      console.error('Navigation error:', err);
    });
  }
}

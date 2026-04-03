import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { DemandeCongeService, DemandeCongeDTO } from '../../../services/demande-conge';
import { LoginService, Employe } from '../../../services/login-service';
import { NotificationService, AppNotification } from '../../../services/notification-service';
@Component({
  selector: 'app-espace-drh',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './espace-drh.html',
  styleUrls: ['./espace-drh.css'],
})
export class EspaceDRH implements OnInit, OnDestroy {
  currentUser: Employe | null = null;
  demandes: DemandeCongeDTO[] = [];
  motifRefusInput: { [key: number]: string } = {}; 
  showRefusMotif: number | null = null; 
  notifications: AppNotification[] = [];
  unreadCount = 0;
  showNotificationsPanel = false;
  private destroy$ = new Subject<void>();
  constructor(
    private demandeService: DemandeCongeService,
    private loginService: LoginService,
    private notificationService: NotificationService,
    private router: Router
  ) {}
  ngOnInit(): void {
    this.currentUser = this.loginService.getCurrentUser();
    if (this.currentUser) {
      this.refreshDemandes();
      this.reloadNotifications();
      interval(30000)
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => {
          this.refreshDemandes();
          this.reloadNotifications();
        });
    }
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  refreshDemandes(): void {
    this.demandeService.getAllDemandes().subscribe({
      next: (demandes) => {
        this.demandes = demandes.filter(d => d.statut === 'EN_ATTENTE_RH');
      },
      error: (err: any) => {
        console.error('Erreur chargement demandes DRH', err);
      }
    });
  }
  validerDRH(id: number, decision: boolean): void {
    const motif = this.motifRefusInput[id] || '';
    if (!decision && !motif.trim()) {
      alert('⚠️ Veuillez entrer un motif de refus.');
      return;
    }
    this.demandeService.validerParDRH(id, decision, motif).subscribe({
      next: (updated) => {
        const result = decision ? '✅ VALIDÉE' : '❌ REFUSÉE';
        alert(`Demande #${updated.id} ${result} avec succès.`);
        this.refreshDemandes();
        this.reloadNotifications();
        if (!decision) {
          this.sendRejectionNotifications(updated, motif);
        }
        delete this.motifRefusInput[id]; 
        this.showRefusMotif = null; 
      },
      error: (err: any) => {
        console.error('Erreur validation DRH :', err);
        alert('❌ Erreur lors de la validation DRH.');
      }
    });
  }
  reloadNotifications(): void {
    if (!this.currentUser) {
      this.notifications = [];
      this.unreadCount = 0;
      return;
    }
    this.notificationService.getAllNotifications(this.currentUser.id).subscribe({
      next: (data: AppNotification[]) => {
        this.notifications = data;
      },
      error: (err: any) => {
        console.error('Erreur chargement notifications', err);
        this.notifications = [];
      }
    });
    this.notificationService.getUnreadCount(this.currentUser.id).subscribe({
      next: (count: number) => {
        this.unreadCount = count;
      },
      error: (err: any) => console.error('Erreur compte notifications', err)
    });
  }
  toggleNotifications(): void {
    this.showNotificationsPanel = !this.showNotificationsPanel;
    if (this.showNotificationsPanel && this.currentUser) {
      this.notificationService.markAllAsRead(this.currentUser.id).subscribe({
        next: () => {
          this.reloadNotifications();
        },
        error: (err: any) => console.error('Erreur marquage notifications', err)
      });
    }
  }
  markNotificationRead(id: number): void {
    this.notificationService.markAsRead(id).subscribe({
      next: () => {
        this.reloadNotifications();
      },
      error: (err: any) => console.error('Erreur marquage notification', err)
    });
  }
  logout(): void {
    this.loginService.clearCurrentUser();
    this.router.navigate(['/login']).catch((err) => console.error('Navigation error:', err));
  }
  private sendRejectionNotifications(demande: DemandeCongeDTO, motif: string): void {
    const messageDemandeur = `Votre demande de congé a été refusée. Motif : ${motif}`;
    this.notificationService.sendNotification(demande.demandeur_id, messageDemandeur).subscribe({
      next: () => console.log('Notification envoyée au demandeur'),
      error: (err) => console.error('Erreur envoi notification demandeur', err)
    });
    if (demande.remplacant_id) {
      const messageRemplacant = `La demande de congé de ${demande.nomDemandeur} a été refusée, pas besoin de le remplacer.`;
      this.notificationService.sendNotification(demande.remplacant_id, messageRemplacant).subscribe({
        next: () => console.log('Notification envoyée au remplaçant'),
        error: (err) => console.error('Erreur envoi notification remplaçant', err)
      });
    }
  }
  viewJustificatif(justificatifUrl: string | undefined, typeConge: string | undefined): void {
    if (!justificatifUrl || typeConge !== 'MALADIE') {
      alert('Aucun justificatif disponible.');
      return;
    }
    const fullUrl = justificatifUrl.startsWith('http') ? justificatifUrl : `http:
    window.open(fullUrl, '_blank');
  }
}

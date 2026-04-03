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
  motifRefusInput: { [key: number]: string } = {}; // Pour les motifs de refus
  showRefusMotif: number | null = null; // ✅ AJOUT: Pour afficher/cacher le modal motif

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

      // ✅ Rafraîchir toutes les 30 secondes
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

  get userInitials(): string {
    if (!this.currentUser) return 'D';
    const pre = this.currentUser.prenom ? this.currentUser.prenom.charAt(0).toUpperCase() : '';
    const nom = this.currentUser.nom ? this.currentUser.nom.charAt(0).toUpperCase() : '';
    return `${pre}${nom}`;
  }

  refreshDemandes(): void {
    this.demandeService.getAllDemandes().subscribe({
      next: (demandes) => {
        // ✅ Filtrer uniquement les demandes EN_ATTENTE_RH
        this.demandes = demandes.filter(d => d.statut === 'EN_ATTENTE_RH');
      },
      error: (err: any) => {
        console.error('Erreur chargement demandes DRH', err);
      }
    });
  }

  /**
   * ✅ Validation DRH avec motif de refus
   */
  validerDRH(id: number, decision: boolean): void {
    const motif = this.motifRefusInput[id] || '';

    // ✅ Vérifier que le motif est rempli si c'est une refus
    if (!decision && !motif.trim()) {
      alert('⚠️ Veuillez entrer un motif de refus.');
      return;
    }

    this.demandeService.validerParDRH(id, decision, motif).subscribe({
      next: (updated) => {
        const result = decision ? '✅ VALIDÉE' : '❌ REFUSÉE';

        if (decision) {
          this.notificationService.addNotification(
            updated.demandeur_id,
            `✅ Votre congé #${updated.id} a été validé par le DRH.`
          );
          if (updated.remplacant_id) {
            this.notificationService.addNotification(
              updated.remplacant_id,
              `✅ Le congé #${updated.id} est validé, vous remplacez ${updated.nomDemandeur}.`
            );
          }
        } else {
          this.notificationService.addNotification(
            updated.demandeur_id,
            `❌ Votre congé #${updated.id} a été refusé par le DRH (motif: ${motif}).`
          );
          if (updated.remplacant_id) {
            this.notificationService.addNotification(
              updated.remplacant_id,
              `❌ Le congé #${updated.id} est refusé par le DRH, vous ne remplacez pas ${updated.nomDemandeur}.`
            );
          }
        }

        alert(`Demande #${updated.id} ${result} avec succès.`);
        this.refreshDemandes();
        this.reloadNotifications();
        delete this.motifRefusInput[id]; // Effacer le motif après soumission
      },
      error: (err: any) => {
        console.error('Erreur validation DRH :', err);
        alert('❌ Erreur lors de la validation DRH.');
      }
    });
  }

  /**
   * ✅ Notifications via HTTP
   */
  reloadNotifications(): void {
    if (!this.currentUser) {
      this.notifications = [];
      this.unreadCount = 0;
      return;
    }

    // Récupérer uniquement les notifications non lues comme demandé
    this.notificationService.getUnreadNotifications(this.currentUser.id).subscribe({
      next: (data: AppNotification[]) => {
        this.notifications = data;
      },
      error: (err: any) => {
        console.error('Erreur chargement notifications', err);
        this.notifications = [];
      }
    });

    // Récupérer le compte des non-lues
    this.notificationService.getUnreadCount(this.currentUser.id).subscribe({
      next: (count: number) => {
        this.unreadCount = count;
      },
      error: (err: any) => console.error('Erreur compte notifications', err)
    });
  }

  toggleNotifications(): void {
    this.showNotificationsPanel = !this.showNotificationsPanel;
    if (this.showNotificationsPanel) {
      this.reloadNotifications();
    }
  }

  markNotificationRead(id: number): void {
    // Suppression immédiate de l'interface (optimistic update)
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.unreadCount = Math.max(0, this.unreadCount - 1);

    this.notificationService.markAsRead(id).subscribe({
      next: () => {
        // Déjà géré localement
      },
      error: (err: any) => console.error('Erreur marquage notification', err)
    });
  }

  logout(): void {
    this.loginService.clearCurrentUser();
    this.router.navigate(['/login']).catch((err) => console.error('Navigation error:', err));
  }

  /**
   * ✅ Visualiser le justificatif PDF (pour les demandes maladie)
   */
  viewJustificatif(justificatifUrl: string | undefined, typeConge: string | undefined): void {
    if (!justificatifUrl || typeConge !== 'MALADIE') {
      alert('Aucun justificatif disponible.');
      return;
    }

    // Ouvre le justificatif automatiquement dans un nouvel onglet pour lecture/téléchargement
    window.open(`assets/${justificatifUrl}`, '_blank');
  }
}

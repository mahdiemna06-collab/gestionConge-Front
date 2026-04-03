import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { DemandeCongeService, DemandeCongeDTO, CreateDemandeRequest } from '../../../services/demande-conge';
import { LoginService, Employe } from '../../../services/login-service';
import { NotificationService, AppNotification } from '../../../services/notification-service';

@Component({
  selector: 'app-espace-employe',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './espace-employe.html',
  styleUrls: ['./espace-employe.css'],
})
export class EspaceEmploye implements OnInit, OnDestroy {
  currentUser: Employe | null = null;

  // ✅ SECTION 1: Mes Demandes (filtrées par statut du demandeur)
  mesDemandes: DemandeCongeDTO[] = [];
  selectedStatut: string = 'EN_ATTENTE_REMPLACANT';
  statuts: string[] = ['EN_ATTENTE_REMPLACANT', 'REJETEE_AUTOMATIQUEMENT', 'EN_ATTENTE_RH', 'VALIDE_RH', 'REFUSE_RH'];

  // ✅ SECTION 2: Demandes de Remplacement (où remplacant_id = currentUser.id)
  demandesRemplacement: DemandeCongeDTO[] = [];
  motifRefusInput: { [key: number]: string } = {}; // Pour les motifs de refus du DRH

  // ✅ SECTION 3: Formulaire
  newDemande = {
    date_deb: '',
    date_fin: '',
    nb_jours: 0,
    justifUrl: '',
    remplacant_id: 0,
    type_conge: ''
  };

  typeConges: string[] = [];
  employes: Employe[] = [];
  uploadedFile: File | null = null;

  // Notifications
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
      this.setTypeConges();
      this.loadEmployes();
      this.loadMesDemandes();
      this.loadDemandesRemplacement();
      this.reloadNotifications();

      // ✅ Rafraîchir les notifications toutes les 30 secondes
      interval(30000)
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => {
          this.reloadNotifications();
          this.loadMesDemandes();
          this.loadDemandesRemplacement();
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setTypeConges(): void {
    this.typeConges = ['ANNUEL', 'MALADIE', 'SANS_SOLDE'];
    if (this.currentUser?.genre === 'FEMME') {
      this.typeConges.push('MATERNITE');
    } else if (this.currentUser?.genre === 'HOMME') {
      this.typeConges.push('PATERNITE');
    }
  }

  get userInitials(): string {
    if (!this.currentUser) return 'U';
    const pre = this.currentUser.prenom ? this.currentUser.prenom.charAt(0).toUpperCase() : '';
    const nom = this.currentUser.nom ? this.currentUser.nom.charAt(0).toUpperCase() : '';
    return `${pre}${nom}`;
  }

  /**
   * ✅ SECTION 1: Charger mes demandes en tant que demandeur
   */
  loadMesDemandes(): void {
    if (this.currentUser) {
      this.demandeService.getDemandeByEmployeIdStatus(this.currentUser.id, this.selectedStatut).subscribe({
        next: (data: DemandeCongeDTO[]) => {
          this.mesDemandes = data;
        },
        error: (err: any) => console.error('Erreur chargement demandes', err)
      });
    }
  }

  onStatutChange(): void {
    this.loadMesDemandes();
  }

  /**
   * ✅ SECTION 2: Charger les demandes DE REMPLACEMENT
   */
  loadDemandesRemplacement(): void {
    if (this.currentUser) {
      this.demandeService.getDemandesRemplacement(this.currentUser.id).subscribe({
        next: (data: DemandeCongeDTO[]) => {
          this.demandesRemplacement = data;
        },
        error: (err: any) => console.error('Erreur chargement demandes de remplacement', err)
      });
    }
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

  markNotificationRead(notificationId: number): void {
    // Suppression immédiate de l'interface (optimistic update)
    this.notifications = this.notifications.filter(n => n.id !== notificationId);
    this.unreadCount = Math.max(0, this.unreadCount - 1);

    this.notificationService.markAsRead(notificationId).subscribe({
      next: () => {
        // Déjà mis à jour localement, pas besoin de tout recharger
      },
      error: (err: any) => console.error('Erreur marquage notification', err)
    });
  }

  logout(): void {
    this.loginService.clearCurrentUser();
    this.router.navigate(['/login']).catch((err) => console.error('Erreur navigation', err));
  }

  private loadEmployes(): void {
    this.loginService.getAllEmployes().subscribe({
      next: (data: Employe[]) => {
        this.employes = data.filter(e => e.id !== this.currentUser?.id);
      },
      error: (err: any) => console.error('Erreur chargement employés', err)
    });
  }

  /**
   * ✅ SECTION 3: Gestion du formulaire
   */
  calculateNbJours(): void {
    if (!this.newDemande.date_deb || !this.newDemande.date_fin) {
      this.newDemande.nb_jours = 0;
      return;
    }
    const start = new Date(this.newDemande.date_deb);
    const end = new Date(this.newDemande.date_fin);
    const diffMs = end.getTime() - start.getTime();
    this.newDemande.nb_jours = diffMs >= 0 ? Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1 : 0;
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file && file.type === 'application/pdf') {
      this.uploadedFile = file;
      this.newDemande.justifUrl = file.name;
    }
  }

  private formatDateForBackend(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  submitDemande(): void {
    if (
      !this.currentUser ||
      !this.newDemande.date_deb ||
      !this.newDemande.date_fin ||
      !this.newDemande.type_conge ||
      this.newDemande.remplacant_id === 0
    ) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (this.newDemande.type_conge === 'MALADIE' && !this.uploadedFile) {
      alert('Pour un congé maladie, un certificat médical (PDF) est obligatoire.');
      return;
    }

    const payload = {
      dateDebut: this.formatDateForBackend(new Date(this.newDemande.date_deb)),
      dateFin: this.formatDateForBackend(new Date(this.newDemande.date_fin)),
      nbJours: Number(this.newDemande.nb_jours),
      justificatifUrl: this.newDemande.justifUrl || '',
      demandeur_id: this.currentUser.id,
      type_conge_id: this.getTypeCongeId(this.newDemande.type_conge),
      remplacant_id: Number(this.newDemande.remplacant_id)
    };

    this.demandeService.createDemande(payload).subscribe({
      next: (created) => {
        alert('✅ Demande soumise avec succès !');
        if (created.remplacant_id) {
          this.notificationService.addNotification(
            created.remplacant_id,
            `Nouvelle demande de remplacement #${created.id} de ${this.currentUser?.prenom} ${this.currentUser?.nom} en attente de votre décision.`
          );
        }
        this.resetForm();
        this.loadMesDemandes();
        this.loadDemandesRemplacement();
        this.reloadNotifications();
      },
      error: (err: any) => {
        console.error('Détail erreur backend :', err);
        const message = err.error?.message || 'Erreur lors de la soumission.';
        alert('❌ ' + message);
      }
    });
  }

  private getTypeCongeId(type: string): number {
    const ids: { [key: string]: number } = { 'ANNUEL': 1, 'MALADIE': 2, 'MATERNITE': 3, 'PATERNITE': 4, 'SANS_SOLDE': 5 };
    return ids[type] || 1;
  }

  private resetForm(): void {
    this.newDemande = { date_deb: '', date_fin: '', nb_jours: 0, justifUrl: '', remplacant_id: 0, type_conge: '' };
    this.uploadedFile = null;
  }

  /**
   * ✅ SECTION 2: Actions sur les demandes de remplacement
   */
  validerRemplacement(demandeId: number, accepte: boolean): void {
    this.demandeService.validerRemplacement(demandeId, accepte).subscribe({
      next: (updated) => {
        if (!updated) {
          alert('❌ Erreur : la demande est introuvable.');
          return;
        }

        if (accepte) {
          this.notificationService.addNotification(
            updated.demandeur_id,
            `✅ Votre demande #${updated.id} a été acceptée par le remplaçant et est en attente de validation DRH.`
          );

          this.loginService.getAllEmployes().subscribe({
            next: (emps) => {
              emps.filter(e => e.role === 'DRH').forEach((drh) => {
                this.notificationService.addNotification(
                  drh.id,
                  `📌 Nouvelle demande #${updated.id} en attente RH (demandeur: ${updated.nomDemandeur}).`
                );
              });
            },
            error: (err: any) => console.error('Erreur récupération DRH', err)
          });
        } else {
          this.notificationService.addNotification(
            updated.demandeur_id,
            `❌ Votre demande #${updated.id} a été rejetée automatiquement par le remplaçant.`
          );
        }

        alert(accepte ? '✅ Remplacement accepté, en attente DRH.' : '❌ Remplacement refusé, demande rejetée automatiquement.');
        this.loadDemandesRemplacement();
        this.loadMesDemandes();
        this.reloadNotifications();
      },
      error: (err: any) => {
        console.error('Erreur validation remplacement', err);
        alert('❌ Erreur lors de la validation.');
      }
    });
  }
}


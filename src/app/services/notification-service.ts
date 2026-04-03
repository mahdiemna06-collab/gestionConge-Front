import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';

export interface AppNotification {
  id: number;
  message: string;
  dateEnvoi: string;
  date?: string;
  lu: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private apiUrl = 'http://localhost:8080/api/notifications';
  private notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  public notifications$ = this.notificationsSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * ✅ Récupérer toutes les notifications via HTTP
   */
  getAllNotifications(userId: number): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${this.apiUrl}/${userId}`);
  }

  /**
   * ✅ Récupérer les notifications non lues
   */
  getUnreadNotifications(userId: number): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${this.apiUrl}/${userId}/unread`);
  }

  /**
   * ✅ Compter les notifications non lues
   */
  getUnreadCount(userId: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/${userId}/unread-count`);
  }

  /**
   * ✅ Marquer une notification comme lue
   */
  markAsRead(notificationId: number): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${notificationId}/mark-read`, {});
  }

  /**
   * ✅ Marquer toutes les notifications comme lues
   */
  markAllAsRead(userId: number): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${userId}/mark-all-read`, {});
  }

  /**
   * ⚠️ COMPATIBILITÉ: Méthode localStorage pour la migration progressive
   * À supprimer une fois les tests terminés
   */
  addNotification(userId: number, message: string): void {
    // Pour now, on peut garder une sauvegarde locale en fallback
    const key = `notifications_${userId}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.unshift({
      id: Date.now(),
      message,
      dateEnvoi: new Date().toISOString(),
      lu: false
    });
    localStorage.setItem(key, JSON.stringify(existing));
  }
}

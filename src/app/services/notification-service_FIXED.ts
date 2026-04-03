import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
export interface AppNotification {
  id: number;
  message: string;
  dateEnvoi: string;
  lu: boolean;
}
@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private apiUrl = 'http:
  private notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  public notifications$ = this.notificationsSubject.asObservable();
  constructor(private http: HttpClient) {}
  getAllNotifications(userId: number): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${this.apiUrl}/${userId}`);
  }
  getUnreadNotifications(userId: number): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${this.apiUrl}/${userId}/unread`);
  }
  getUnreadCount(userId: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/${userId}/unread-count`);
  }
  markAsRead(notificationId: number): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${notificationId}/mark-read`, {});
  }
  markAllAsRead(userId: number): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${userId}/mark-all-read`, {});
  }
  sendNotification(userId: number, message: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/send`, { userId, message });
  }
  addNotification(userId: number, message: string): void {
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

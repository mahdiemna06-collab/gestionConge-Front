import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export interface Employe {
  id: number;
  nom: string;
  prenom: string;
  username: string;
  role: string;
  genre: string;
  etat: string;
}

interface LoginResponse {
  token: string;
  user: Employe;
}

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private apiUrl = 'http://localhost:8080/api/employes';
  private authUrl = 'http://localhost:8080/api/auth';
  private currentUserSubject = new BehaviorSubject<Employe | null>(this.getInitialUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) { }

  getAllEmployes(): Observable<Employe[]> {
    return this.http.get<Employe[]>(this.apiUrl);
  }

  private getInitialUser(): Employe | null {
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('currentEmploye');
      return storedUser ? JSON.parse(storedUser) : null;
    }
    return null;
  }

  getCurrentUser(): Employe | null {
    return this.currentUserSubject.value;
  }

  setCurrentUser(user: Employe): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentEmploye', JSON.stringify(user));
    }
    this.currentUserSubject.next(user);
  }

  clearCurrentUser(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('currentEmploye');
      localStorage.removeItem('jwt_token');
    }
    this.currentUserSubject.next(null);
  }

  login(username: string, password: string): Observable<Employe | null> {
    const url = `${this.authUrl}/login?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
    return this.http.post<LoginResponse>(url, {}).pipe(
      map(response => {
        if (response && response.token && response.user) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('jwt_token', response.token);
          }
          this.setCurrentUser(response.user);
          return response.user;
        }
        return null;
      }),
      catchError(() => {
        return of(null);
      })
    );
  }

  isAuthenticated(): boolean {
    return this.getCurrentUser() !== null;
  }

  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user ? user.role : null;
  }
}

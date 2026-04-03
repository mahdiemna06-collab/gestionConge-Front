import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// 1. On définit clairement les interfaces exportées
export interface DemandeCongeDTO {
  id: number;
  dateDebut: string;
  dateFin: string;
  nbJours: number;
  statut: string;
  justificatifUrl: string;
  demandeur_id: number;
  remplacant_id: number;
  type_conge_id: number;
  nomDemandeur?: string;
  nomRemplacant?: string;
  typeCongeLibelle?: string;
  motifRefus?: string;
}

export interface CreateDemandeRequest {
  dateDebut: string;
  dateFin: string;
  nbJours: number;
  justificatifUrl: string;
  demandeur_id: number;
  type_conge_id: number;
  remplacant_id: number;
}

@Injectable({
  providedIn: 'root',
})
export class DemandeCongeService { // Renommé pour éviter la confusion avec l'interface
  private apiUrl = 'http://localhost:8080/api/conges';

  constructor(private http: HttpClient) {}

  getAllDemandes(): Observable<DemandeCongeDTO[]> {
    return this.http.get<DemandeCongeDTO[]>(this.apiUrl);
  }

  getDemandeByEmployeIdStatus(id: number, statut: string): Observable<DemandeCongeDTO[]> {
    return this.http.get<DemandeCongeDTO[]>(`${this.apiUrl}/mes-demandes/${id}?statut=${statut}`);
  }

  createDemande(data: CreateDemandeRequest): Observable<DemandeCongeDTO> {
    return this.http.post<DemandeCongeDTO>(`${this.apiUrl}/demander`, data);
  }

  getDemandesRemplacement(remplacantId: number): Observable<DemandeCongeDTO[]> {
    return this.http.get<DemandeCongeDTO[]>(`${this.apiUrl}/demandes-remplacement/${remplacantId}`);
  }

  validerRemplacement(id: number, accepte: boolean): Observable<DemandeCongeDTO> {
    return this.http.put<DemandeCongeDTO>(`${this.apiUrl}/valider-remplacement/${id}?accepte=${accepte}`, {});
  }

  validerParDRH(id: number, decision: boolean, motif?: string): Observable<DemandeCongeDTO> {
    const motifParam = motif && motif.trim() !== '' ? `&motifRefus=${encodeURIComponent(motif)}` : '';
    return this.http.put<DemandeCongeDTO>(`${this.apiUrl}/valider-drh/${id}?decision=${decision}${motifParam}`, {});
  }
}

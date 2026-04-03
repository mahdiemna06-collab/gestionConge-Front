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
  motifRefus?: string;
  demandeur_id: number;
  remplacant_id: number;
  type_conge_id: number;
  nomDemandeur?: string;
  nomRemplacant?: string;
  typeCongeLibelle?: string;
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
export class DemandeCongeService {
  private apiUrl = 'http://localhost:8080/api/conges';

  constructor(private http: HttpClient) {}

  getAllDemandes(): Observable<DemandeCongeDTO[]> {
    return this.http.get<DemandeCongeDTO[]>(this.apiUrl);
  }

  getDemandeByEmployeIdStatus(id: number, statut: string): Observable<DemandeCongeDTO[]> {
    return this.http.get<DemandeCongeDTO[]>(`${this.apiUrl}/mes-demandes/${id}?statut=${statut}`);
  }

  // ✅ NOUVEAU: Récupérer les demandes DE REMPLACEMENT pour un employé
  getDemandesRemplacement(remplacantId: number): Observable<DemandeCongeDTO[]> {
    return this.http.get<DemandeCongeDTO[]>(`${this.apiUrl}/demandes-remplacement/${remplacantId}`);
  }

  createDemande(data: CreateDemandeRequest): Observable<DemandeCongeDTO> {
    return this.http.post<DemandeCongeDTO>(`${this.apiUrl}/demander`, data);
  }

  validerRemplacement(id: number, accepte: boolean): Observable<DemandeCongeDTO> {
    return this.http.put<DemandeCongeDTO>(`${this.apiUrl}/valider-remplacement/${id}?accepte=${accepte}`, {});
  }

  // ✅ CORRECTION: Ajouter motifRefus comme paramètre
  validerParDRH(id: number, decision: boolean, motifRefus?: string): Observable<DemandeCongeDTO> {
    let url = `${this.apiUrl}/valider-drh/${id}?decision=${decision}`;
    if (motifRefus) {
      url += `&motifRefus=${encodeURIComponent(motifRefus)}`;
    }
    return this.http.put<DemandeCongeDTO>(url, {});
  }
}

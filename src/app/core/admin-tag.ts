import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminTag {
  id: string;
  name: string;
  active: boolean;
}

export interface AdminTagRequest {
  name: string;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminTagService {
  private readonly base = `${environment.apiBaseUrl}/admin/tags`;

  constructor(private http: HttpClient) {}

  list(): Observable<AdminTag[]> {
    return this.http.get<AdminTag[]>(this.base);
  }

  create(req: AdminTagRequest): Observable<AdminTag> {
    return this.http.post<AdminTag>(this.base, req);
  }

  update(id: string, req: AdminTagRequest): Observable<AdminTag> {
    return this.http.put<AdminTag>(`${this.base}/${encodeURIComponent(id)}`, req);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${encodeURIComponent(id)}`);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminBrand {
  id: string;
  name: string;
  active: boolean;
}

export interface AdminBrandRequest {
  name: string;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminBrandService {
  private readonly base = `${environment.apiBaseUrl}/admin/brands`;

  constructor(private http: HttpClient) {}

  list(): Observable<AdminBrand[]> {
    return this.http.get<AdminBrand[]>(this.base);
  }

  create(req: AdminBrandRequest): Observable<AdminBrand> {
    return this.http.post<AdminBrand>(this.base, req);
  }

  update(id: string, req: AdminBrandRequest): Observable<AdminBrand> {
    return this.http.put<AdminBrand>(`${this.base}/${encodeURIComponent(id)}`, req);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${encodeURIComponent(id)}`);
  }
}

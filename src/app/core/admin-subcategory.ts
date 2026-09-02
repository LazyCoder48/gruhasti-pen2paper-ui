import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminSubCategory {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  active: boolean;
}

export interface AdminSubCategoryRequest {
  categoryId: string;
  name: string;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminSubCategoryService {
  private readonly base = `${environment.apiBaseUrl}/admin/subcategories`;

  constructor(private http: HttpClient) {}

  list(categoryId?: string): Observable<AdminSubCategory[]> {
    let params = new HttpParams();
    if (categoryId) {
      params = params.set('categoryId', categoryId);
    }
    return this.http.get<AdminSubCategory[]>(this.base, { params });
  }

  create(req: AdminSubCategoryRequest): Observable<AdminSubCategory> {
    return this.http.post<AdminSubCategory>(this.base, req);
  }

  update(id: string, req: AdminSubCategoryRequest): Observable<AdminSubCategory> {
    return this.http.put<AdminSubCategory>(`${this.base}/${encodeURIComponent(id)}`, req);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${encodeURIComponent(id)}`);
  }
}

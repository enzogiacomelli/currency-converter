import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, timer } from 'rxjs';
import { catchError, shareReplay, switchMap, take, tap } from 'rxjs/operators';

interface CacheEntry {
  timestamp: number;
  data: any;
}

@Injectable({
  providedIn: 'root',
})
export class CurrencyService {

  private apiUrl = 'https://api.exchangerate-api.com/v4/latest/';
  private cacheDuration = 5 * 60 * 1000;
  private cache = new Map<string, CacheEntry>();
  private pendingRequests = new Map<string, Observable<any>>();
  private refreshTimers = new Map<string, number>();

  constructor(private http: HttpClient) {}

  getRates(base: string): Observable<any> {
    const cached = this.cache.get(base);
    const now = Date.now();

    if (cached && now - cached.timestamp < this.cacheDuration) {
      return of(cached.data);
    }

    if (!this.pendingRequests.has(base)) {
      const request$ = this.http.get(`${this.apiUrl}${base}`).pipe(
        tap((data) => this.updateCache(base, data)),
        shareReplay({ bufferSize: 1, refCount: true }),
        catchError((error) => {
          this.pendingRequests.delete(base);
          throw error;
        })
      );

      this.pendingRequests.set(base, request$);
      request$.pipe(take(1)).subscribe({
        next: () => this.pendingRequests.delete(base),
        error: () => this.pendingRequests.delete(base)
      });
      this.startRefreshTimer(base);
    }

    return this.pendingRequests.get(base)!;
  }

  hasCachedRates(base: string): boolean {
    const cached = this.cache.get(base);
    return !!cached && Date.now() - cached.timestamp < this.cacheDuration;
  }

  private updateCache(base: string, data: any): void {
    this.cache.set(base, { timestamp: Date.now(), data });
  }

  private startRefreshTimer(base: string): void {
    if (this.refreshTimers.has(base)) {
      return;
    }

    const timerId = window.setInterval(() => {
      this.http.get(`${this.apiUrl}${base}`).pipe(
        take(1),
        tap((data) => this.updateCache(base, data)),
        catchError(() => of(null))
      ).subscribe();
    }, this.cacheDuration);

    this.refreshTimers.set(base, timerId);
  }
}

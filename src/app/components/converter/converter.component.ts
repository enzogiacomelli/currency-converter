import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { take } from 'rxjs';
import { CurrencyService } from '../../services/currency.service';

@Component({
  selector: 'app-converter',
  imports: [CommonModule, FormsModule],
  templateUrl: './converter.component.html',
  styleUrl: './converter.component.css',
})
export class ConverterComponent implements OnInit {

  amount = 1;
  fromCurrency = 'USD';
  toCurrency = 'EUR';
  convertedAmount: number | null = null;
  isLoading = false;
  lastUpdated: string | null = null;

  currencies = ['BRL', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'SEK', 'NZD'];

  constructor(private currencyService: CurrencyService) {}

  ngOnInit() {
    this.convert();
  }

  convert() {
    if (!this.amount || this.amount <= 0) {
      this.convertedAmount = null;
      this.isLoading = false;
      return;
    }

    this.isLoading = !this.currencyService.hasCachedRates(this.fromCurrency);
    this.currencyService.getRates(this.fromCurrency).pipe(take(1)).subscribe({
      next: (data: any) => {
        const rate = data.rates[this.toCurrency];
        this.convertedAmount = this.amount * rate;
        this.lastUpdated = new Date().toLocaleTimeString();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erro ao buscar taxas:', error);
        this.convertedAmount = null;
        this.isLoading = false;
      }
    });
  }
}

import { Component, input } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-topbar',
  imports: [TranslatePipe],
  styleUrl: './app-topbar.css',
  templateUrl: './app-topbar.html',
})
export class AppTopbar {
  readonly breadcrumb = input('Fiscalización');
  currentLang = 'es';
  readonly languages = ['es', 'en'];

  constructor(private readonly translate: TranslateService) {
    this.currentLang = translate.getCurrentLang() ?? 'es';
  }

  useLanguage(language: string): void {
    this.currentLang = language;
    this.translate.use(language);
  }
}

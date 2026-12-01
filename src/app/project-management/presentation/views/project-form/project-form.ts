import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { Router, RouterLink } from '@angular/router';
import { AppNavigation } from '../../../../app-navigation';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { ProjectManagementStore } from '../../../application/project-management.store';

@Component({
  selector: 'app-project-form',
  imports: [FormsModule, RouterLink, AppShell, TranslatePipe],
  templateUrl: './project-form.html',
  styleUrl: './project-form.css',
})
export class ProjectForm {
  protected readonly navigation = inject(AppNavigation).items;
  private readonly store = inject(ProjectManagementStore);
  private readonly router = inject(Router);

  protected name = '';
  protected description = '';
  protected location = '';
  protected readonly saving = signal(false);
  protected readonly message = signal('');

  protected save(): void {
    if (!this.name.trim() || !this.location.trim()) {
      this.message.set('projectForm.required');
      return;
    }

    this.saving.set(true);
    this.message.set('');
    this.store.createProject(this.name.trim(), this.description.trim(), this.location.trim()).subscribe({
      next: (project) => this.router.navigate(['/projects', project.id]),
      error: () => {
        this.saving.set(false);
        this.message.set('projectForm.error');
      },
    });
  }
}

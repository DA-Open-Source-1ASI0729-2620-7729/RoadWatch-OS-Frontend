import { TranslatePipe } from '@ngx-translate/core';
import { Component, OnInit, ViewChild, AfterViewInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatPaginatorModule, MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterModule } from '@angular/router';
import { ProjectDashboardViewModel } from '../../model/project-dashboard.vm';
import { ProjectPortfolioHttpService } from '../../../infrastructure/project-portfolio-http.service';
import { AppShell } from '../../../../shared/layout/app-shell/app-shell';
import { AppNavigation } from '../../../../app-navigation';
import { AuthStore } from '../../../../identity-access/application/auth.store';
import { TranslatePaginatorIntl } from '../../../../shared/translate-paginator-intl';

@Component({
  selector: 'app-portafolio-lista',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useClass: TranslatePaginatorIntl }],
  imports: [TranslatePipe,
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatTooltipModule,
    MatSelectModule,
    MatProgressBarModule,
    AppShell,
  ],
  templateUrl: './portafolio-lista.html',
  styleUrl: './portafolio-lista.css',
})
export class PortafolioLista implements OnInit, AfterViewInit {
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  private readonly portfolio = inject(ProjectPortfolioHttpService);
  private readonly auth = inject(AuthStore);
  protected readonly navigation = inject(AppNavigation).items;
  protected readonly canCreateProjects = computed(() =>
    this.auth.user()?.role?.permissions.some((permission) => permission.code === 'projects.write'),
  );

  displayedColumns = [
    'id',
    'nombre',
    'supervisor',
    'saludAmbiental',
    'alertasActivas',
    'incidentes',
    'estado',
    'acciones',
  ];
  filterEstado = '';
  searchQuery = '';
  dataSource = new MatTableDataSource<ProjectDashboardViewModel>([]);

  ngOnInit(): void {
    this.portfolio.load().subscribe((projects) => {
      this.dataSource.data = projects;
      this.applyFilter();
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.dataSource.filterPredicate = (data: ProjectDashboardViewModel, filter: string) => {
      const f = JSON.parse(filter);
      const matchSearch =
        !f.search ||
        data.nombre.toLowerCase().includes(f.search) ||
        data.supervisor.toLowerCase().includes(f.search) ||
        data.ubicacion.toLowerCase().includes(f.search);
      const matchEstado = !f.estado || data.estado === f.estado;
      return matchSearch && matchEstado;
    };
  }

  applyFilter(): void {
    this.dataSource.filter = JSON.stringify({
      search: this.searchQuery.toLowerCase().trim(),
      estado: this.filterEstado,
    });
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.filterEstado = '';
    this.applyFilter();
  }

  getSaludColor(v: number): string {
    return v >= 80 ? '#23A277' : v >= 60 ? '#E5A93C' : '#D64545';
  }

  getSaludLabel(v: number): string {
    return v >= 80 ? 'feedback.healthOptimal' : v >= 60 ? 'feedback.healthModerate' : 'modules.text130';
  }

  getEstadoLabel(e: string): string {
    return (
      (
        { en_progreso: 'En progreso', pausado: 'Pausado', completado: 'Completado' } as Record<
          string,
          string
        >
      )[e] ?? e
    );
  }
}

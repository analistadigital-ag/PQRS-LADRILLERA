// estadisticas.component.ts - versión completa con filtro dinámico
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { PqrsService } from '../../../services/pqrs.service';
import { LoadingService } from '../../../services/loading.service';
import { Subject, debounceTime, takeUntil } from 'rxjs';

@Component({
  selector: 'app-estadisticas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BaseChartDirective
  ],
  templateUrl: './estadisticas.component.html',
})
export class EstadisticasComponent implements OnInit, OnDestroy {
  // Configuración común para gráficos de torta
  public pieChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: { font: { size: 11 } }
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label ?? '';
            const value = typeof context.parsed === 'number' ? context.parsed : 0;
            const total = (context.dataset.data as number[])
              .filter((v): v is number => typeof v === 'number')
              .reduce((a, b) => a + b, 0);
            const percentage = total ? Math.round((value / total) * 100) : 0;
            return `${label}: ${value} (${percentage}%)`;
          }
        }
      }
    }
  };

  // Configuración para gráfico de barras horizontal
  public barChartHorizontalOptions: ChartConfiguration['options'] = {
    responsive: true,
    indexAxis: 'y' as const,
    scales: {
      x: {
        beginAtZero: true,
        title: { display: true, text: 'Cantidad', font: { size: 12 } }
      },
      y: {
        ticks: { font: { size: 11 } }
      }
    }
  };

  // Configuración para gráfico de línea
  public lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    scales: {
      x: {
        title: { display: true, text: 'Mes', font: { size: 12 } }
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: 'Cantidad', font: { size: 12 } }
      }
    }
  };

  // Tipos de gráficos
  public pieChartType: ChartType = 'pie';
  public barChartType: ChartType = 'bar';
  public lineChartType: ChartType = 'line';

  // Datasets para gráficos
  public pieChartDataTipo: ChartData<'pie'> = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: ['#3B82F6', '#10B981', '#EF4444', '#F59E0B', '#8B5CF6', '#EC4899'],
      borderWidth: 1
    }]
  };

  public pieChartDataEstado: ChartData<'pie'> = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: ['#6B7280', '#3B82F6', '#10B981', '#EF4444', '#9CA3AF'],
      borderWidth: 1
    }]
  };

  public barChartDataEvolucion: ChartData<'bar'> = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Total PQRS',
        backgroundColor: '#3B82F6',
        borderColor: '#2563EB',
        borderWidth: 1
      },
      {
        data: [],
        label: 'Finalizados',
        backgroundColor: '#10B981',
        borderColor: '#059669',
        borderWidth: 1
      }
    ]
  };

  public barChartDataAreas: ChartData<'bar'> = {
    labels: [],
    datasets: [{
      data: [],
      label: 'PQRS por Área',
      backgroundColor: '#8B5CF6',
      borderColor: '#7C3AED',
      borderWidth: 1
    }]
  };

  public lineChartDataHoras: ChartData<'line'> = {
    labels: [],
    datasets: [{
      data: [],
      label: 'PQRS por Hora',
      borderColor: '#F59E0B',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      fill: true,
      tension: 0.4
    }]
  };

  // Variables de datos
  estadisticas: any = null;
  loading = false;
  error = '';
  filtroMeses = 6;
  fechaActualizacion = '';
  periodoInfo = '';

  coloresTipo = ['#3B82F6', '#10B981', '#EF4444', '#F59E0B', '#8B5CF6'];
  coloresEstado = ['#6B7280', '#3B82F6', '#EF4444', '#10B981', '#9CA3AF'];
  coloresAreas = [
    '#3B82F6', '#10B981', '#EF4444', '#F59E0B', '#8B5CF6',
    '#EC4899', '#06B6D4', '#8B5CF6', '#F59E0B', '#EF4444',
    '#10B981', '#3B82F6', '#6B7280'
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private pqrsService: PqrsService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.cargarEstadisticas();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  cargarEstadisticas() {
    this.loading = true;
    this.loadingService.show();
    this.error = '';

    this.pqrsService.obtenerEstadisticas(this.filtroMeses).subscribe({
      next: (response) => {
        if (response.success) {
          this.estadisticas = response.data;
          this.fechaActualizacion = response.fecha_consulta;
          this.periodoInfo = this.generarTextoPeriodo();
          this.procesarDatosParaGraficos();
          this.actualizarGraficos();
        } else {
          this.error = 'Error al cargar estadísticas';
        }
        this.loading = false;
        this.loadingService.hide();
      },
      error: (err) => {
        this.error = 'Error de conexión con el servidor';
        this.loading = false;
        this.loadingService.hide();
        console.error(err);
      }
    });
  }

  generarTextoPeriodo(): string {
    const meses = this.filtroMeses;
    const hoy = new Date();
    const fechaInicio = new Date();
    fechaInicio.setMonth(fechaInicio.getMonth() - meses);

    const opciones: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    };

    const fechaInicioStr = fechaInicio.toLocaleDateString('es-ES', opciones);
    const fechaFinStr = hoy.toLocaleDateString('es-ES', opciones);

    return `${fechaInicioStr} - ${fechaFinStr}`;
  }

  filtrarPorMeses() {
    this.cargarEstadisticas();
  }

  procesarDatosParaGraficos() {
    // Procesar colores dinámicamente
    if (this.estadisticas?.por_tipo) {
      this.estadisticas.por_tipo.forEach((item: any, index: number) => {
        item.color = this.coloresTipo[index % this.coloresTipo.length];
      });
    }

    if (this.estadisticas?.por_estado) {
      this.estadisticas.por_estado.forEach((item: any, index: number) => {
        item.color = this.coloresEstado[index % this.coloresEstado.length];
      });
    }

    if (this.estadisticas?.por_area) {
      this.estadisticas.por_area.forEach((item: any, index: number) => {
        item.color = this.coloresAreas[index % this.coloresAreas.length];
      });
    }
  }

  actualizarGraficos() {
    // Gráfico de tipos
    if (this.estadisticas?.por_tipo) {
      this.pieChartDataTipo.labels = this.estadisticas.por_tipo.map((item: any) => `${item.tipo} (${item.porcentaje}%)`);
      this.pieChartDataTipo.datasets[0].data = this.estadisticas.por_tipo.map((item: any) => item.cantidad);
    }

    // Gráfico de estados
    if (this.estadisticas?.por_estado) {
      this.pieChartDataEstado.labels = this.estadisticas.por_estado.map((item: any) => `${item.estado} (${item.porcentaje}%)`);
      this.pieChartDataEstado.datasets[0].data = this.estadisticas.por_estado.map((item: any) => item.cantidad);
    }

    // Gráfico de evolución mensual
    if (this.estadisticas?.evolucion_mensual) {
      this.barChartDataEvolucion.labels = this.estadisticas.evolucion_mensual.map((item: any) => item.mes);
      this.barChartDataEvolucion.datasets[0].data = this.estadisticas.evolucion_mensual.map((item: any) => item.total);
      this.barChartDataEvolucion.datasets[1].data = this.estadisticas.evolucion_mensual.map((item: any) => item.finalizados);
    }

    // Gráfico de áreas
    if (this.estadisticas?.por_area) {
      this.barChartDataAreas.labels = this.estadisticas.por_area.map((item: any) => item.area);
      this.barChartDataAreas.datasets[0].data = this.estadisticas.por_area.map((item: any) => item.cantidad);
    }

    // Gráfico por hora
    if (this.estadisticas?.por_hora) {
      this.lineChartDataHoras.labels = this.estadisticas.por_hora.map((item: any) => `${item.hora}:00`);
      this.lineChartDataHoras.datasets[0].data = this.estadisticas.por_hora.map((item: any) => item.cantidad);
    }
  }

  // Métodos auxiliares
  calcularPorcentaje(partial: number, total: number): number {
    if (!total) return 0;
    return Math.round((partial / total) * 100);
  }

  formatNumber(num: number): string {
    return num?.toLocaleString('es-ES') || '0';
  }

  getEstadoColor(estado: string): string {
    const colores: { [key: string]: string } = {
      'PENDIENTE': 'bg-gray-100 text-gray-800',
      'EN PROCESO': 'bg-blue-100 text-blue-800',
      'FINALIZADO': 'bg-green-100 text-green-800',
      'RECHAZADO': 'bg-red-100 text-red-800',
      'CANCELADO': 'bg-yellow-100 text-yellow-800'
    };
    return colores[estado] || 'bg-gray-100 text-gray-800';
  }

  getTiempoPromedio(): string {
    const horas = this.estadisticas?.totales?.tiempo_promedio_horas;
    if (!horas) return 'N/A';

    if (horas < 24) return `${Math.round(horas)} horas`;
    const dias = Math.floor(horas / 24);
    const horasRestantes = Math.round(horas % 24);
    return `${dias}d ${horasRestantes}h`;
  }

  // Método para formatear el período del filtro
  getTextoFiltroMeses(): string {
    switch (this.filtroMeses) {
      case 3: return 'Últimos 3 meses';
      case 6: return 'Últimos 6 meses';
      case 12: return 'Último año';
      case 24: return 'Últimos 2 años';
      default: return `${this.filtroMeses} meses`;
    }
  }
}
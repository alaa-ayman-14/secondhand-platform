import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { AccountLayout } from '../shared/account-layout/account-layout';
import {
  AnalyticsService,
  AuthService,
  DashboardPeriod,
  SellerDashboardStats,
} from '../core/services';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  imports: [AccountLayout, DecimalPipe, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnDestroy {
  private analyticsService = inject(AnalyticsService);
  private authService = inject(AuthService);

  @ViewChild('statusCanvas') statusCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('weeklyCanvas') weeklyCanvas?: ElementRef<HTMLCanvasElement>;

  private statusChart?: Chart;
  private weeklyChart?: Chart;

  selectedPeriod = signal<DashboardPeriod>('30d');
  loading = signal<boolean>(true);
  usingPreviewData = signal<boolean>(false);

  stats = signal<SellerDashboardStats>({
    activeListings: 0,
    itemsSold: 0,
    totalViews: 0,
    totalSaves: 0,
    statusBreakdown: {
      soldCount: 0,
      availableCount: 0,
      soldPercent: 0,
      availablePercent: 0,
    },
    weeklySalesChart: {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
      values: [0, 0, 0, 0],
    },
    topListings: [],
  });

  constructor() {
    effect(() => {
      // Re-runs automatically when Firebase Auth restores session or period changes
      const user = this.authService.currentFirebaseUser();
      const period = this.selectedPeriod();
      this.loadDashboard(Boolean(user), period);
    });
  }

  onPeriodChange(period: DashboardPeriod): void {
    this.selectedPeriod.set(period);
  }

  private async loadDashboard(isAuthenticated: boolean, period: DashboardPeriod): Promise<void> {
    this.loading.set(true);

    if (!isAuthenticated) {
      this.usingPreviewData.set(true);
      this.stats.set(this.getPreviewStats(period));
      this.loading.set(false);
      setTimeout(() => this.renderCharts(), 0);
      return;
    }

    try {
      const data = await this.analyticsService.getSellerDashboardStats(period);
      this.usingPreviewData.set(false);
      this.stats.set(data);
    } catch {
      this.usingPreviewData.set(true);
      this.stats.set(this.getPreviewStats(period));
    } finally {
      this.loading.set(false);
      setTimeout(() => this.renderCharts(), 0);
    }
  }

  private renderCharts(): void {
    this.renderStatusDonut();
    this.renderWeeklyBarChart();
  }

  private renderStatusDonut(): void {
    if (!this.statusCanvas) return;
    this.statusChart?.destroy();

    const { soldPercent, availablePercent } = this.stats().statusBreakdown;
    const hasData = soldPercent > 0 || availablePercent > 0;

    this.statusChart = new Chart(this.statusCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Sold', 'Available'],
        datasets: [
          {
            data: hasData ? [soldPercent, availablePercent] : [0, 100],
            backgroundColor: ['#225c4b', '#b9ccb8'],
            borderWidth: 0,
            hoverOffset: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '78%',
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: hasData,
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.parsed}%`,
            },
          },
        },
      },
    });
  }

  private renderWeeklyBarChart(): void {
    if (!this.weeklyCanvas) return;
    this.weeklyChart?.destroy();

    const { labels, values } = this.stats().weeklySalesChart;
    const peakValue = Math.max(...values, 0);
    const barColors = values.map((val) =>
      val === peakValue && val > 0 ? '#225c4b' : '#b9ccb8'
    );

    this.weeklyChart = new Chart(this.weeklyCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: barColors,
            borderRadius: { topLeft: 6, topRight: 6 },
            borderSkipped: false,
            barThickness: 28,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y} items sold`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: '#e4e8e1' },
            ticks: {
              color: '#77827d',
              font: { family: 'Inter', size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: {
              color: '#ecefe9',
            },
            ticks: {
              stepSize: 2,
              color: '#77827d',
              font: { family: 'Inter', size: 11 },
            },
          },
        },
      },
    });
  }

  private getPreviewStats(period: DashboardPeriod): SellerDashboardStats {
    const multiplier = period === '7d' ? 0.35 : period === 'all' ? 1.8 : 1;
    const itemsSold = Math.max(1, Math.round(6 * multiplier));

    return {
      activeListings: 4,
      itemsSold,
      totalViews: Math.round(2486 * multiplier),
      totalSaves: Math.round(86 * multiplier),
      statusBreakdown: {
        soldCount: 6,
        availableCount: 4,
        soldPercent: 65,
        availablePercent: 35,
      },
      weeklySalesChart: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        values: period === '7d' ? [0, 0, 0, 3] : [8, 3, 12, 5],
      },
      topListings: [
        {
          id: 'preview-1',
          sellerId: 'preview',
          sellerName: 'You',
          sellerAvatar: '/images/profile.png',
          title: 'Sony WH-1000XM5',
          description: 'Noise cancelling wireless headphones',
          price: 190,
          category: 'Electronics',
          condition: 'Like new',
          location: 'North Beach',
          photoUrl: '/images/chair.png',
          status: 'Sold',
          views: 208,
          saves: 19,
          createdAt: new Date(),
        },
        {
          id: 'preview-2',
          sellerId: 'preview',
          sellerName: 'You',
          sellerAvatar: '/images/profile.png',
          title: 'Mid-century lounge chair',
          description: 'Solid walnut frame lounge chair',
          price: 180,
          category: 'Furniture',
          condition: 'Like new',
          location: 'Mission District',
          photoUrl: '/images/chair.png',
          status: 'Available',
          views: 124,
          saves: 12,
          createdAt: new Date(),
        },
        {
          id: 'preview-3',
          sellerId: 'preview',
          sellerName: 'You',
          sellerAvatar: '/images/profile.png',
          title: 'Mushroom table lamp',
          description: 'Warm ambient glass lamp',
          price: 45,
          category: 'Furniture',
          condition: 'Like new',
          location: 'Sunset District',
          photoUrl: '/images/chair.png',
          status: 'Available',
          views: 86,
          saves: 8,
          createdAt: new Date(),
        },
      ],
    };
  }

  ngOnDestroy(): void {
    this.statusChart?.destroy();
    this.weeklyChart?.destroy();
  }
}
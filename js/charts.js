window.destroyCharts = function() {
  if (window.state.charts.trend) window.state.charts.trend.destroy();
  if (window.state.charts.category) window.state.charts.category.destroy();
  if (window.state.charts.resTime) window.state.charts.resTime.destroy();
};

window.initDashboardCharts = function() {
  const ctxTrend = document.getElementById('trendChart');
  if (ctxTrend) {
    if (window.state.charts.trend) window.state.charts.trend.destroy();
    window.state.charts.trend = new Chart(ctxTrend, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Incidents Resolved',
          data: [65, 78, 72, 89, 110, 45, 52],
          borderColor: '#2563EB',
          backgroundColor: 'rgba(37, 99, 235, 0.1)',
          fill: true,
          tension: 0.4
        }, {
          label: 'Total Open',
          data: [18, 14, 22, 19, 14, 8, 11],
          borderColor: '#7C3AED',
          backgroundColor: 'rgba(124, 58, 237, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' }
        }
      }
    });
  }

  const ctxCat = document.getElementById('categoryChart');
  if (ctxCat) {
    if (window.state.charts.category) window.state.charts.category.destroy();
    window.state.charts.category = new Chart(ctxCat, {
      type: 'doughnut',
      data: {
        labels: ['Access / Identity', 'Database Ops', 'Network / VPN', 'Software Setup'],
        datasets: [{
          data: [45, 20, 15, 20],
          backgroundColor: ['#2563EB', '#7C3AED', '#10B981', '#F59E0B']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }
};

window.initAnalyticsCharts = function() {
  const ctxTime = document.getElementById('resolutionTimeChart');
  if (ctxTime) {
    if (window.state.charts.resTime) window.state.charts.resTime.destroy();
    window.state.charts.resTime = new Chart(ctxTime, {
      type: 'bar',
      data: {
        labels: ['IT Ops', 'HR', 'Finance', 'Sales', 'Marketing'],
        datasets: [{
          label: 'Avg. Resolution (Minutes)',
          data: [4.2, 8.5, 12.1, 5.6, 9.2],
          backgroundColor: '#7C3AED'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
};

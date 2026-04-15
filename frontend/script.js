// Variables globales
let fullData = [];
let metrics = {};
let chart;
let currentChartType = 'line';
let currentTheme = 'dark';
let useFallbackData = false;

const isLocalFile = window.location.protocol === 'file:';
const API_BASE = isLocalFile ? 'http://127.0.0.1:5000' : '';

function apiPath(path) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

async function fetchApi(path, options = {}) {
  return fetch(apiPath(path), { cache: 'no-store', ...options });
}

async function checkBackend() {
  try {
    const response = await fetchApi('/api/health');
    return response.ok;
  } catch (error) {
    console.error('Error health check:', error);
    return false;
  }
}

const fallbackData = [
  { date: '2026-04-01', steps: 8300, calories: 2100, sleep_hours: 7.2 },
  { date: '2026-04-02', steps: 9500, calories: 2250, sleep_hours: 7.5 },
  { date: '2026-04-03', steps: 7600, calories: 1980, sleep_hours: 6.8 },
  { date: '2026-04-04', steps: 10400, calories: 2400, sleep_hours: 8.0 },
  { date: '2026-04-05', steps: 6800, calories: 1900, sleep_hours: 6.5 },
  { date: '2026-04-06', steps: 11300, calories: 2550, sleep_hours: 7.8 },
  { date: '2026-04-07', steps: 9700, calories: 2300, sleep_hours: 7.3 },
  { date: '2026-04-08', steps: 8200, calories: 2050, sleep_hours: 7.0 },
  { date: '2026-04-09', steps: 12000, calories: 2700, sleep_hours: 8.1 },
  { date: '2026-04-10', steps: 8900, calories: 2150, sleep_hours: 6.9 }
];

function computeMetrics(data) {
  if (!data || data.length === 0) {
    return {
      best_day: '--',
      worst_day: '--',
      low_activity_days: 0,
      high_activity_days: 0,
      total_calories: 0,
      avg_weekly_steps: 0
    };
  }

  const bestDay = data.reduce((best, item) => item.steps > best.steps ? item : best, data[0]);
  const worstDay = data.reduce((worst, item) => item.steps < worst.steps ? item : worst, data[0]);
  const lowActivityDays = data.filter(item => item.steps < 5000).length;
  const highActivityDays = data.filter(item => item.steps >= 10000).length;
  const totalCalories = data.reduce((sum, item) => sum + item.calories, 0);
  const avgWeeklySteps = Math.round(data.reduce((sum, item) => sum + item.steps, 0) / data.length);

  return {
    best_day: bestDay.date,
    worst_day: worstDay.date,
    low_activity_days: lowActivityDays,
    high_activity_days: highActivityDays,
    total_calories: totalCalories,
    avg_weekly_steps: avgWeeklySteps
  };
}

// Mostrar/ocultar loader
function showLoader(show = true) {
  const loader = document.getElementById('loader');
  if (loader) {
    if (show) {
      loader.classList.remove('hidden');
    } else {
      loader.classList.add('hidden');
    }
  }
}

// Mostrar/ocultar mensaje de sin datos
function showNoData(show = true, message = 'Verifica la conexión y asegúrate de que el servidor esté activo.') {
  const noData = document.getElementById('noData');
  const noDataMessage = document.getElementById('noDataMessage');
  if (noDataMessage) {
    noDataMessage.innerText = message;
  }
  if (noData) {
    if (show) {
      noData.classList.remove('hidden');
    } else {
      noData.classList.add('hidden');
    }
  }
}

function showStatus(message = '', show = true) {
  const statusMessage = document.getElementById('statusMessage');
  if (!statusMessage) return;
  statusMessage.innerText = message;
  if (show && message) {
    statusMessage.classList.remove('hidden');
  } else {
    statusMessage.classList.add('hidden');
  }
}

// Cargar datos del dashboard
async function loadDashboard() {
  useFallbackData = false;
  let dataLoaded = false;

  showLoader(true);
  showNoData(false);
  showStatus('', false);

  if (isLocalFile) {
    const backendAlive = await checkBackend();
    if (!backendAlive) {
      fullData = fallbackData.slice();
      metrics = computeMetrics(fullData);
      useFallbackData = true;
      showStatus('No se detecta servidor backend en http://127.0.0.1:5000. Ejecuta python backend/app.py y abre el panel desde http://localhost:5000', true);
      renderDashboard(fullData);
      showLoader(false);
      return;
    }
  }

  try {
    const resData = await fetchApi('/api/data');
    if (!resData.ok) {
      throw new Error(`HTTP error! status: ${resData.status}`);
    }
    fullData = await resData.json();
    dataLoaded = fullData && fullData.length > 0;
  } catch (error) {
    console.error('Error al cargar datos:', error);
    fullData = fallbackData.slice();
    metrics = computeMetrics(fullData);
    useFallbackData = true;
    showStatus('Mostrando datos locales porque la API de datos no respondió. Asegúrate de ejecutar el servidor con python backend/app.py y abrir el panel en http://localhost:5000', true);
  }

  if (dataLoaded) {
    try {
      const resMetrics = await fetchApi('/api/metrics');
      if (!resMetrics.ok) {
        throw new Error(`HTTP error! status: ${resMetrics.status}`);
      }
      metrics = await resMetrics.json();
    } catch (error) {
      console.error('Error al cargar métricas:', error);
      metrics = computeMetrics(fullData);
      showStatus('Mostrando métricas locales porque la API de métricas falló.', true);
    }
  }

  if (fullData.length > 0) {
    const dates = fullData.map(d => d.date).sort();
    const startDateEl = document.getElementById('startDate');
    const endDateEl = document.getElementById('endDate');
    if (startDateEl) startDateEl.value = dates[0];
    if (endDateEl) endDateEl.value = dates[dates.length - 1];

    renderDashboard(fullData);
    showLoader(false);
    showNoData(false);
  } else {
    showLoader(false);
    showNoData(true, 'No se encontraron registros. Revisa el archivo de datos o la API.');
  }
}

// Renderizar el dashboard completo
function renderDashboard(data) {
  if (data.length === 0) {
    showNoData(true);
    return;
  }
  
  showNoData(false);
  renderKPIs(data);
  renderWeeklySummary(data);
  renderChart(data);
  renderLowPerformanceDays(data);
}

// Renderizar KPIs
function renderKPIs(data) {
  const avgSteps = data.reduce((a, b) => a + b.steps, 0) / data.length;
  const avgCalories = data.reduce((a, b) => a + b.calories, 0) / data.length;
  const avgSleep = data.reduce((a, b) => a + b.sleep_hours, 0) / data.length;
  const totalSteps = data.reduce((a, b) => a + b.steps, 0);
  const goalSteps = 10000;
  const progress = Math.min(100, Math.round((avgSteps / goalSteps) * 100));
  
  const avgStepsEl = document.getElementById("avgSteps");
  if (avgStepsEl) avgStepsEl.innerText = Math.round(avgSteps).toLocaleString();
  const avgCaloriesEl = document.getElementById("avgCalories");
  if (avgCaloriesEl) avgCaloriesEl.innerText = Math.round(avgCalories).toLocaleString();
  const avgSleepEl = document.getElementById("avgSleep");
  if (avgSleepEl) avgSleepEl.innerText = avgSleep.toFixed(1);
  const totalStepsEl = document.getElementById("totalSteps");
  if (totalStepsEl) totalStepsEl.innerText = totalSteps.toLocaleString();
  
  const bestDayElement = document.getElementById("bestDay");
  if (bestDayElement) bestDayElement.innerText = metrics.best_day || "--";
  
  const worstDayElement = document.getElementById("worstDay");
  if (worstDayElement) worstDayElement.innerText = metrics.worst_day || "--";
  
  const lowActivityElement = document.getElementById("lowActivity");
  if (lowActivityElement) lowActivityElement.innerText = metrics.low_activity_days || "--";
  
  const highActivityElement = document.getElementById("highActivity");
  if (highActivityElement) highActivityElement.innerText = metrics.high_activity_days || "--";
  
  const totalCaloriesElement = document.getElementById("totalCalories");
  if (totalCaloriesElement) totalCaloriesElement.innerText = (metrics.total_calories || 0).toLocaleString();
  
  const avgWeeklyStepsElement = document.getElementById("avgWeeklySteps");
  if (avgWeeklyStepsElement) avgWeeklyStepsElement.innerText = Math.round(metrics.avg_weekly_steps || 0).toLocaleString() + " pasos";
  
  const progressElement = document.getElementById("progress");
  if (progressElement) progressElement.innerText = progress + "%";
}

// Renderizar resumen semanal
function renderWeeklySummary(data) {
  const weeklyStats = calculateWeeklyStats(data);
  
  const weeklyStepsElement = document.getElementById("weeklySteps");
  if (weeklyStepsElement) weeklyStepsElement.innerText = Math.round(weeklyStats.totalSteps).toLocaleString() + " pasos";
  
  const avgWeeklyStepsElement = document.getElementById("avgWeeklySteps");
  if (avgWeeklyStepsElement) avgWeeklyStepsElement.innerText = Math.round(weeklyStats.avgSteps).toLocaleString() + " pasos";
  
  const trendElement = document.getElementById("trend");
  if (trendElement) trendElement.innerText = computeTrend(data);
}

// Calcular estadísticas semanales
function calculateWeeklyStats(data) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  const weekData = data.filter(d => new Date(d.date) >= weekAgo);
  
  if (weekData.length === 0) {
    return { avgSteps: 0, avgCalories: 0, avgSleep: 0, totalSteps: 0 };
  }
  
  const avgSteps = weekData.reduce((a, b) => a + b.steps, 0) / weekData.length;
  const avgCalories = weekData.reduce((a, b) => a + b.calories, 0) / weekData.length;
  const avgSleep = weekData.reduce((a, b) => a + b.sleep_hours, 0) / weekData.length;
  const totalSteps = weekData.reduce((a, b) => a + b.steps, 0);
  
  return { avgSteps, avgCalories, avgSleep, totalSteps };
}

function computeTrend(data) {
  const last7 = data.slice(-7);
  const prev7 = data.slice(-14, -7);

  if (prev7.length === 0 || last7.length === 0) {
    return 'Estable';
  }

  const avgLast = last7.reduce((sum, item) => sum + item.steps, 0) / last7.length;
  const avgPrev = prev7.reduce((sum, item) => sum + item.steps, 0) / prev7.length;

  if (avgLast > avgPrev + 500) return 'En mejora';
  if (avgLast < avgPrev - 500) return 'En descenso';
  return 'Estable';
}

// Renderizar gráfico
function renderChart(data) {
  const labels = data.map(d => d.date);
  const steps = data.map(d => d.steps);
  const calories = data.map(d => d.calories);
  const sleep = data.map(d => d.sleep_hours);
  
  const canvas = document.getElementById("chart");
  const ctx = canvas.getContext('2d');
  
  if (chart) chart.destroy();
  
  const isDark = currentTheme === 'dark';
  
  chart = new Chart(ctx, {
    type: currentChartType,
    data: {
      labels: labels,
      datasets: [{
        label: "Pasos",
        data: steps,
        borderColor: isDark ? "#00d4ff" : "#007bff",
        backgroundColor: isDark ? "rgba(0, 212, 255, 0.2)" : "rgba(0, 123, 255, 0.2)",
        borderWidth: 2,
        fill: currentChartType === 'line',
        tension: 0.4
      }, {
        label: "Calorías",
        data: calories,
        borderColor: isDark ? "#ff6b6b" : "#dc3545",
        backgroundColor: isDark ? "rgba(255, 107, 107, 0.2)" : "rgba(220, 53, 69, 0.2)",
        borderWidth: 2,
        fill: currentChartType === 'line',
        tension: 0.4
      }, {
        label: "Sueño (horas)",
        data: sleep,
        borderColor: isDark ? "#4ecdc4" : "#28a745",
        backgroundColor: isDark ? "rgba(78, 205, 196, 0.2)" : "rgba(40, 167, 69, 0.2)",
        borderWidth: 2,
        fill: currentChartType === 'line',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: {
            color: isDark ? "#ffffff" : "#212529",
            font: {
              size: 12
            }
          }
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: isDark ? "rgba(0, 0, 0, 0.8)" : "rgba(255, 255, 255, 0.9)",
          titleColor: isDark ? "#ffffff" : "#212529",
          bodyColor: isDark ? "#ffffff" : "#212529",
          borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
          borderWidth: 1
        }
      },
      scales: {
        x: {
          ticks: {
            color: isDark ? "#b0b0b0" : "#6c757d"
          },
          grid: {
            color: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: isDark ? "#b0b0b0" : "#6c757d"
          },
          grid: {
            color: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"
          }
        }
      },
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false
      }
    }
  });
}

// Renderizar días de bajo rendimiento
function renderLowPerformanceDays(data) {
  const lowDays = data.filter(d => d.steps < 5000 || d.calories < 1500).slice(0, 10);
  
  const container = document.getElementById("lowDaysList");
  if (!container) return;
  
  container.innerHTML = "";
  
  if (lowDays.length === 0) {
    container.innerHTML = "<p style='text-align: center; color: var(--text-secondary); padding: 2rem;'>¡Excelente! No hay días de bajo rendimiento.</p>";
    return;
  }
  
  lowDays.forEach(day => {
    const item = document.createElement("div");
    item.className = "low-day-item" + (day.steps < 3000 ? " low" : "");
    
    item.innerHTML = `
      <div class="date">${day.date}</div>
      <div class="value">${day.steps.toLocaleString()} pasos</div>
    `;
    
    container.appendChild(item);
  });
}

// Filtrar datos
function filterData() {
  const start = document.getElementById("startDate").value;
  const end = document.getElementById("endDate").value;
  
  const filtered = fullData.filter(d => {
    return (!start || d.date >= start) &&
           (!end || d.date <= end);
  });
  
  renderDashboard(filtered);
}

// Resetear filtros
function resetData() {
  if (fullData.length > 0) {
    const dates = fullData.map(d => d.date).sort();
    document.getElementById("startDate").value = dates[0];
    document.getElementById("endDate").value = dates[dates.length - 1];
  }
  renderDashboard(fullData);
}

// Cambiar tipo de gráfico
function changeChartType() {
  currentChartType = document.getElementById("chartType").value;
  const currentData = getCurrentFilteredData();
  renderChart(currentData);
}

// Obtener datos filtrados actuales
function getCurrentFilteredData() {
  const start = document.getElementById("startDate").value;
  const end = document.getElementById("endDate").value;
  
  return fullData.filter(d => {
    return (!start || d.date >= start) &&
           (!end || d.date <= end);
  });
}

// Exportar datos
function exportData() {
  if (fullData.length === 0) {
    alert('No hay datos para exportar.');
    return;
  }
  
  const csvContent = "data:text/csv;charset=utf-8,"
    + "Fecha,Pasos,Calorías,Sueño\n"
    + fullData.map(row => `${row.date},${row.steps},${row.calories},${row.sleep_hours}`).join("\n");
  
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "fitness_data.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Toggle tema
function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.body.classList.toggle('light-theme', currentTheme === 'light');
  
  // Guardar preferencia en localStorage
  localStorage.setItem('theme', currentTheme);
  
  // Actualizar icono del botón
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.innerText = currentTheme === 'dark' ? '☀️' : '🌙';
  }
  
  // Re-renderizar gráfico con nuevo tema
  const currentData = getCurrentFilteredData();
  if (currentData.length > 0) {
    renderChart(currentData);
  }
}

// Inicializar tema
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  currentTheme = savedTheme;
  document.body.classList.toggle('light-theme', savedTheme === 'light');
  
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.innerText = currentTheme === 'dark' ? '☀️' : '🌙';
    themeToggle.addEventListener('click', toggleTheme);
  }

  const retryButton = document.getElementById('retryButton');
  if (retryButton) {
    retryButton.addEventListener('click', () => {
      loadDashboard();
    });
  }
}

// Event listeners
document.addEventListener('DOMContentLoaded', async () => {
  if (isLocalFile) {
    const backendAlive = await checkBackend();
    if (backendAlive) {
      window.location.href = 'http://127.0.0.1:5000/';
      return;
    }
  }

  initTheme();
  loadDashboard();
});
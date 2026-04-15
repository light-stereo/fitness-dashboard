async function loadCSV() {
  const res = await fetch('data/fitness_data.csv');
  const text = await res.text();

  const rows = text.split('\n').slice(1);

  const dates = [], steps = [], calories = [], sleep = [];

  rows.forEach(row => {
    const cols = row.split(',');
    if (cols.length < 4) return;

    dates.push(cols[0]);
    steps.push(Number(cols[1]));
    calories.push(Number(cols[2]));
    sleep.push(Number(cols[3]));
  });

  createChart("stepsChart", dates, steps, "Steps");
  createChart("caloriesChart", dates, calories, "Calories");
  createChart("sleepChart", dates, sleep, "Sleep");
}

function createChart(id, labels, data, label) {
  new Chart(document.getElementById(id), {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: label,
        data: data,
        borderWidth: 2
      }]
    }
  });
}

async function loadMetrics() {
  const res = await fetch('metrics.json');
  const data = await res.json();

  document.getElementById('avgSteps').innerText = data.avg_steps;
  document.getElementById('avgCalories').innerText = data.avg_calories;
  document.getElementById('avgSleep').innerText = data.avg_sleep;
  document.getElementById('totalSteps').innerText = data.total_steps;
}

loadCSV();
loadMetrics();
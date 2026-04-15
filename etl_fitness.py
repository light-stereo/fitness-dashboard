import pandas as pd
import json
import random
from datetime import datetime, timedelta

# Generar dataset automáticamente (90 días)
start_date = datetime(2026, 1, 1)

data = []

for i in range(90):
    date = start_date + timedelta(days=i)

    steps = random.randint(3000, 15000)
    calories = random.randint(1600, 2800)
    sleep = round(random.uniform(4.5, 8.5), 1)

    data.append([date.strftime("%Y-%m-%d"), steps, calories, sleep])

df = pd.DataFrame(data, columns=["date", "steps", "calories", "sleep_hours"])

# Guardar CSV automáticamente
import os
os.makedirs("data", exist_ok=True)
df.to_csv("data/fitness_data.csv", index=False)

# Métricas
metrics = {
    "avg_steps": round(df['steps'].mean(), 2),
    "avg_calories": round(df['calories'].mean(), 2),
    "avg_sleep": round(df['sleep_hours'].mean(), 2),
    "total_steps": int(df['steps'].sum()),
    "best_day": str(df.loc[df['steps'].idxmax()]['date']),
    "worst_day": str(df.loc[df['steps'].idxmin()]['date']),
    "low_activity_days": int(df[df['steps'] < 6000].shape[0])
}

# Guardar JSON
with open("metrics.json", "w") as f:
    json.dump(metrics, f, indent=4)

print("✅ Proyecto generado completamente (CSV + JSON)")
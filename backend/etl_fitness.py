import pandas as pd
import json
import random
from datetime import datetime, timedelta

# Generar dataset más realista (90 días)
start_date = datetime(2026, 1, 1)

data = []

for i in range(90):
    date = start_date + timedelta(days=i)
    weekday = date.weekday()  # 0=Monday, 6=Sunday
    
    # Ajustar pasos basado en día de la semana (más en fines de semana)
    base_steps = 8000 if weekday < 5 else 12000
    steps = random.randint(base_steps - 2000, base_steps + 2000)
    
    # Calorías relacionadas con pasos
    calories = int(steps * 0.04 + random.randint(-200, 200))
    
    # Sueño: menos en días laborables
    base_sleep = 7.5 if weekday < 5 else 8.5
    sleep = round(random.uniform(base_sleep - 1, base_sleep + 0.5), 1)
    
    data.append([date.strftime("%Y-%m-%d"), steps, calories, sleep])

df = pd.DataFrame(data, columns=["date", "steps", "calories", "sleep_hours"])

# Guardar CSV
import os
os.makedirs("data", exist_ok=True)
df.to_csv("data/fitness_data.csv", index=False)

# Métricas mejoradas
metrics = {
    "avg_steps": round(df['steps'].mean(), 2),
    "avg_calories": round(df['calories'].mean(), 2),
    "avg_sleep": round(df['sleep_hours'].mean(), 2),
    "total_steps": int(df['steps'].sum()),
    "best_day": str(df.loc[df['steps'].idxmax()]['date']),
    "worst_day": str(df.loc[df['steps'].idxmin()]['date']),
    "low_activity_days": int(df[df['steps'] < 6000].shape[0]),
    "high_activity_days": int(df[df['steps'] > 10000].shape[0]),
    "total_calories": int(df['calories'].sum()),
    "avg_weekly_steps": round(df.groupby(df['date'].str[:7])['steps'].mean().mean(), 2)
}

# Guardar JSON
with open("metrics.json", "w") as f:
    json.dump(metrics, f, indent=4)

print("✅ Dataset de fitness generado con datos más realistas (CSV + JSON)")
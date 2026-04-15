from flask import Flask, jsonify, send_from_directory, abort
import pandas as pd
import os
import json
import logging

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FRONTEND_DIR = os.path.join(BASE_DIR, 'frontend')
DATA_FILE = os.path.join(BASE_DIR, 'data', 'fitness_data.csv')
METRICS_FILE = os.path.join(BASE_DIR, 'metrics.json')

app = Flask(__name__, static_folder=None)

logging.basicConfig(level=logging.INFO)
app.logger.setLevel(logging.INFO)

@app.after_request
def add_cors(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    response.headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    return response

def load_data():
    if not os.path.exists(DATA_FILE):
        raise FileNotFoundError(f"Archivo de datos no encontrado: {DATA_FILE}")
    df = pd.read_csv(DATA_FILE)
    return df


def serialize_records(records):
    try:
        json_string = json.dumps(records, default=str, ensure_ascii=False)
        return json.loads(json_string)
    except Exception:
        return records

@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'message': 'API viva'}), 200


@app.route('/api/data')
def data():
    try:
        df = load_data()
        records = df.where(pd.notnull(df), None).to_dict(orient='records')
        return jsonify(serialize_records(records))
    except FileNotFoundError as error:
        app.logger.error(error)
        return jsonify({'error': 'Datos no encontrados', 'details': str(error)}), 404
    except Exception as error:
        app.logger.error(error)
        return jsonify({'error': 'Error interno del servidor', 'details': str(error)}), 500

@app.route('/api/metrics')
def metrics():
    try:
        if not os.path.exists(METRICS_FILE):
            raise FileNotFoundError(f"Archivo de métricas no encontrado: {METRICS_FILE}")
        with open(METRICS_FILE, 'r', encoding='utf-8') as f:
            metrics_data = json.load(f)
        return jsonify(metrics_data)
    except FileNotFoundError as error:
        app.logger.error(error)
        return jsonify({'error': 'Métricas no encontradas', 'details': str(error)}), 404
    except json.JSONDecodeError as error:
        app.logger.error(error)
        return jsonify({'error': 'Archivo de métricas inválido', 'details': str(error)}), 500
    except Exception as error:
        app.logger.error(error)
        return jsonify({'error': 'Error interno del servidor', 'details': str(error)}), 500

@app.route('/')
def index():
    return send_from_directory(FRONTEND_DIR, 'index.html')

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory(FRONTEND_DIR, path)

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=5000, debug=True)
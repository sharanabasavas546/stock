from flask import Flask, request, jsonify
from flask_cors import CORS
from ml_model import get_stock_prediction

import os

# Serve static files directly from the frontend directory
frontend_folder = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))
app = Flask(__name__, static_folder=frontend_folder, static_url_path='')
# Enable CORS so our frontend can easily fetch without origin restrictions
CORS(app)

@app.route('/')
def serve_login():
    return app.send_static_file('login.html')

@app.route('/dashboard')
def serve_index():
    return app.send_static_file('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json
    
    if not data:
        return jsonify({"error": "No input provided"}), 400
        
    ticker = data.get('ticker')
    start_date = data.get('start_date')
    end_date = data.get('end_date')
    
    if not ticker or not start_date or not end_date:
        return jsonify({"error": "Please provide ticker, start_date, and end_date"}), 400
        
    prediction_result = get_stock_prediction(ticker, start_date, end_date)
    
    if "error" in prediction_result:
        return jsonify(prediction_result), 400
        
    return jsonify(prediction_result)

if __name__ == '__main__':
    # Run the server on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)

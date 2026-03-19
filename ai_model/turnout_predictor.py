"""
AI Turnout Predictor — Scikit-learn Model

Trains a simple regression model to predict voter turnout percentage
for a polling booth based on features like capacity, load, accessibility, etc.

Usage:
  python turnout_predictor.py
"""

import json
import os
import numpy as np

try:
    from sklearn.ensemble import GradientBoostingRegressor
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import mean_absolute_error, r2_score
    import joblib
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False
    print("[WARN] scikit-learn not installed. Install with: pip install scikit-learn joblib")
    print("[INFO] Running in demo mode with simple weighted formula.\n")


def generate_training_data(n_samples=500):
    """Generate synthetic training data for turnout prediction."""
    np.random.seed(42)
    
    data = []
    for _ in range(n_samples):
        capacity = np.random.randint(200, 1200)
        current_load = np.random.randint(0, capacity)
        is_accessible = np.random.choice([0, 1], p=[0.3, 0.7])
        has_ramp = np.random.choice([0, 1], p=[0.4, 0.6])
        has_wheelchair = np.random.choice([0, 1], p=[0.5, 0.5])
        has_water = np.random.choice([0, 1], p=[0.2, 0.8])
        has_shade = np.random.choice([0, 1], p=[0.3, 0.7])
        is_urban = 1 if capacity > 600 else 0
        district_factor = np.random.uniform(0.5, 1.0)
        
        # Simulate turnout based on real-world-like factors
        base_turnout = 55 + np.random.normal(0, 8)
        load_effect = -(current_load / capacity) * 15
        access_effect = is_accessible * 5 + has_ramp * 3 + has_wheelchair * 2
        facility_effect = has_water * 2 + has_shade * 2
        urban_effect = -is_urban * 5  # Urban areas tend to have lower turnout
        district_effect = district_factor * 10
        
        turnout = base_turnout + load_effect + access_effect + facility_effect + urban_effect + district_effect
        turnout = max(20, min(95, turnout))
        
        data.append({
            'capacity': capacity,
            'current_load': current_load,
            'load_ratio': current_load / capacity,
            'is_accessible': is_accessible,
            'has_ramp': has_ramp,
            'has_wheelchair': has_wheelchair,
            'has_water': has_water,
            'has_shade': has_shade,
            'is_urban': is_urban,
            'district_factor': district_factor,
            'turnout': round(turnout, 1)
        })
    
    return data


def train_model(data):
    """Train the turnout prediction model."""
    if not HAS_SKLEARN:
        print("[DEMO] Skipping model training (scikit-learn not available)")
        return None
    
    features = ['capacity', 'current_load', 'load_ratio', 'is_accessible',
                'has_ramp', 'has_wheelchair', 'has_water', 'has_shade',
                'is_urban', 'district_factor']
    
    X = np.array([[d[f] for f in features] for d in data])
    y = np.array([d['turnout'] for d in data])
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    model = GradientBoostingRegressor(
        n_estimators=100,
        max_depth=4,
        learning_rate=0.1,
        random_state=42
    )
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"\n[MODEL] Training complete!")
    print(f"  MAE:  {mae:.2f}%")
    print(f"  R²:   {r2:.4f}")
    print(f"  Features: {features}")
    
    # Feature importance
    print(f"\n[FEATURE IMPORTANCE]")
    for name, imp in sorted(zip(features, model.feature_importances_), key=lambda x: -x[1]):
        print(f"  {name:20s}: {imp:.4f}")
    
    return model


def predict_turnout_simple(booth):
    """Fallback weighted formula (no ML required)."""
    load_ratio = booth.get('current_load', 0) / max(booth.get('capacity', 1), 1)
    is_accessible = booth.get('is_accessible', True)
    
    base = 60
    base -= load_ratio * 20
    base += 8 if is_accessible else 0
    base += 3 if booth.get('has_ramp') else 0
    base += 2 if booth.get('has_wheelchair') else 0
    base += 2 if booth.get('has_water') else 0
    base += 2 if booth.get('has_shade') else 0
    base -= 5 if booth.get('capacity', 0) > 600 else 0
    
    return max(25, min(95, round(base, 1)))


if __name__ == '__main__':
    print("=" * 60)
    print("  VoteChain AI — Turnout Prediction Model")
    print("=" * 60)
    
    # Generate data
    print("\n[1/3] Generating synthetic training data...")
    data = generate_training_data(500)
    print(f"  Generated {len(data)} samples")
    
    # Save training data
    os.makedirs('output', exist_ok=True)
    with open('output/training_data.json', 'w') as f:
        json.dump(data, f, indent=2)
    print(f"  Saved to output/training_data.json")
    
    # Train
    print("\n[2/3] Training model...")
    model = train_model(data)
    
    if model and HAS_SKLEARN:
        # Save model
        joblib.dump(model, 'output/turnout_model.pkl')
        print(f"\n  Model saved to output/turnout_model.pkl")
    
    # Demo predictions
    print("\n[3/3] Demo predictions:")
    test_booths = [
        {'name': 'Urban School', 'capacity': 800, 'current_load': 200, 'is_accessible': True, 'has_ramp': True, 'has_wheelchair': True, 'has_water': True, 'has_shade': True},
        {'name': 'Rural Center', 'capacity': 300, 'current_load': 50, 'is_accessible': False, 'has_ramp': False, 'has_wheelchair': False, 'has_water': True, 'has_shade': False},
        {'name': 'Town Hall', 'capacity': 600, 'current_load': 400, 'is_accessible': True, 'has_ramp': True, 'has_wheelchair': False, 'has_water': True, 'has_shade': True},
    ]
    
    for booth in test_booths:
        predicted = predict_turnout_simple(booth)
        print(f"  {booth['name']:20s}: {predicted}% predicted turnout")
    
    print("\n✅ Done!")

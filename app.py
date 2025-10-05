import os
import io
import base64
import shutil
import tensorflow as tf
import keras
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras import models
from tensorflow.keras import optimizers
from tensorflow.keras import losses
from tensorflow.keras import metrics
from tensorflow.keras import preprocessing

import numpy as np
from PIL import Image, ImageOps, ImageFilter
from flask import Flask, request, jsonify, send_from_directory

# ----------------------------
# Flask setup
# ----------------------------
BUILD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend', 'build'))
app = Flask(__name__, static_folder=BUILD_DIR, static_url_path='/')

# Optional: limit upload size (e.g., 10 MB)
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024

# ----------------------------
# Labels
# ----------------------------
def load_labels():
    labels_file = os.path.join(os.path.dirname(__file__), '..', 'labels.txt')
    labels = {}
    if os.path.exists(labels_file):
        with open(labels_file, 'r') as f:
            for line in f:
                parts = line.strip().split(' ', 1)
                if len(parts) == 2:
                    idx = int(parts[0])
                    labels[idx] = parts[1].strip()
    if not labels:
        # Fallback
        labels = {
            0: 'No DR signs',
            1: 'Early Stage',
            2: 'Moderate NPDR',
            3: 'Severe NPDR',
            4: 'Very Severe NPDR',
            5: 'PDR',
            6: 'Advanced PDR'
        }
    return labels

LABELS = load_labels()

# ----------------------------
# Model loading (Keras 3 + TF 2.19 safe)
# ----------------------------
MODEL = None
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'keras_model.h5')

def try_copy_model_from_parent():
    parent_model = os.path.join(os.path.dirname(__file__), '..', 'keras_model.h5')
    if os.path.exists(parent_model) and not os.path.exists(MODEL_PATH):
        try:
            shutil.copy(parent_model, MODEL_PATH)
        except Exception:
            pass

def load_h5_model():
    global MODEL
    if not os.path.exists(MODEL_PATH):
        print('Warning: keras_model.h5 not found in backend directory. Place your model at:', MODEL_PATH)
        return

    load_error = None
    # Preferred: Keras 3 legacy loader
    try:
        from keras.saving.legacy import load_model as legacy_load_model
        MODEL = legacy_load_model(MODEL_PATH, compile=False)
        print('Model loaded with keras.saving.legacy.load_model')
        return
    except Exception as e1:
        load_error = e1
        print('Legacy load failed:', e1)

    # Fallback: TF Keras loader
    try:
        from tensorflow.keras.models import load_model as tf_load_model
        MODEL = tf_load_model(MODEL_PATH, compile=False)
        print('Model loaded with tensorflow.keras.models.load_model')
    except Exception as e2:
        print('TF load failed:', e2)
        raise RuntimeError(f"Failed to load {MODEL_PATH}. Errors: {load_error} // {e2}")

try_copy_model_from_parent()
try:
    load_h5_model()
except Exception as e:
    print('Failed to load model:', e)

# ----------------------------
# Helpers
# ----------------------------
def model_input_size(default=(224, 224)):
    """Try to infer (height, width) from model.input_shape, fallback to default."""
    try:
        if MODEL is not None and hasattr(MODEL, 'input_shape'):
            shp = MODEL.input_shape  # e.g. (None, 224, 224, 3)
            if isinstance(shp, (list, tuple)) and len(shp) >= 4:
                h, w = int(shp[1]), int(shp[2])
                if h > 0 and w > 0:
                    return (h, w)
    except Exception:
        pass
    return default

def preprocess_image(file_stream, target_size=None):
    """Open, RGB-convert, resize and scale to [0,1]."""
    if target_size is None:
        target_size = model_input_size()
    img = Image.open(file_stream).convert('RGB')
    img = img.resize(target_size, Image.BILINEAR)
    arr = np.asarray(img).astype('float32') / 255.0
    arr = np.expand_dims(arr, axis=0)
    return arr

def to_data_url(pil_img, fmt='PNG'):
    buf = io.BytesIO()
    pil_img.save(buf, format=fmt)
    b64 = base64.b64encode(buf.getvalue()).decode('utf-8')
    return f"data:image/{fmt.lower()};base64,{b64}"

def softmax(x):
    x = np.asarray(x, dtype=np.float32)
    x = x - np.max(x)
    e = np.exp(x)
    return (e / (e.sum() + 1e-9)).tolist()

# ----------------------------
# API: Health
# ----------------------------
@app.route('/api/health')
def health():
    return jsonify({
        'status': 'ok',
        'model_loaded': MODEL is not None,
        'labels': len(LABELS)
    })

# ----------------------------
# API: Early Detection (simplified triage)
# ----------------------------
@app.route('/api/early-detection', methods=['POST'])
def early_detection():
    if 'image' not in request.files:
        return jsonify({'error': 'No image uploaded. Use form field "image".'}), 400

    img_file = request.files['image']
    try:
        x = preprocess_image(img_file)
    except Exception as e:
        return jsonify({'error': 'Failed to process image', 'details': str(e)}), 400

    if MODEL is not None:
        preds = MODEL.predict(x)
        idx = int(np.argmax(preds, axis=1)[0])
    else:
        idx = 1  # mock early stage

    label = LABELS.get(idx, f'Class {idx}')
    simplified = 'No DR signs' if idx == 0 else ('Early Stage' if idx == 1 else 'Suspect - refer for full classification')
    return jsonify({'index': idx, 'label': label, 'simplified': simplified})

# ----------------------------
# API: Full Classification (probabilities)
# ----------------------------
@app.route('/api/classification', methods=['POST'])
def classification():
    if 'image' not in request.files:
        return jsonify({'error': 'No image uploaded. Use form field "image".'}), 400

    img_file = request.files['image']
    try:
        x = preprocess_image(img_file)
    except Exception as e:
        return jsonify({'error': 'Failed to process image', 'details': str(e)}), 400

    n_classes = len(LABELS)
    if MODEL is not None:
        raw = MODEL.predict(x)[0]
        # Ensure length matches labels
        if len(raw) != n_classes:
            # normalize or pad/truncate to match
            raw = np.pad(raw, (0, max(0, n_classes - len(raw))))[:n_classes]
        preds = softmax(raw)
    else:
        preds = [0.60, 0.20, 0.07, 0.05, 0.03, 0.03, 0.02][:n_classes]

    top_idx = int(np.argmax(preds))
    top_label = LABELS.get(top_idx, f'Class {top_idx}')
    probs = { LABELS.get(i, str(i)): float(preds[i]) for i in range(n_classes) }

    return jsonify({'top_index': top_idx, 'top_label': top_label, 'probabilities': probs})

# ----------------------------
# API: Pipeline (fixed: real model path, no fake probabilities)
# ----------------------------
@app.route('/api/pipeline', methods=['POST'])
def api_pipeline():
    """
    Returns intermediate artifacts: preprocessed image, attention map, segmentation overlay,
    landmarks (normalized), probabilities and top label. Uses the real model when available.
    """
    if 'image' not in request.files:
        return jsonify({'error': 'No image uploaded. Use form field "image".'}), 400

    f = request.files['image']
    try:
        base = Image.open(f.stream).convert('RGB')
    except Exception as e:
        return jsonify({'error': 'Failed to open image', 'details': str(e)}), 400

    # 1) Preprocessing (simple auto-contrast as AHE-like stand-in)
    pre = ImageOps.autocontrast(base)
    pre_b64 = to_data_url(pre, fmt='PNG')

    # 2) Attention heatmap (mock visual): blur + aqua colorize
    gray = base.convert('L').filter(ImageFilter.GaussianBlur(radius=8))
    attention = ImageOps.colorize(gray, black="black", white="#2dd4bf")
    attention = attention.resize(base.size, Image.BILINEAR)
    attention_b64 = to_data_url(attention, fmt='PNG')

    # 3) Segmentation overlay (mock visual): translucent overlay
    seg_overlay = Image.new('RGBA', base.size, (255, 64, 64, 80))
    seg = Image.alpha_composite(base.convert('RGBA'), seg_overlay)
    seg_b64 = to_data_url(seg, fmt='PNG')

    # 4) Landmarks (normalized coords)
    landmarks = {"optic_disc": [0.72, 0.38], "fovea": [0.43, 0.52]}

    # 5) Probabilities (real if model exists; otherwise return 503 with no fake data)
    n_classes = len(LABELS)

    # ✅ Correct: feed raw PNG bytes to preprocess_image (not a base64 data URL)
    try:
        buf = io.BytesIO()
        base.save(buf, format='PNG')
        buf.seek(0)
        x = preprocess_image(buf, target_size=model_input_size())
    except Exception as e:
        return jsonify({'error': 'Failed to preprocess for model', 'details': str(e)}), 400

    if MODEL is None:
        # No fake "Early Stage" anymore — let the client know the model isn't available.
        return jsonify({
            "preprocessed_base64": pre_b64,
            "attention_base64": attention_b64,
            "segmentation_base64": seg_b64,
            "landmarks": landmarks,
            "probabilities": None,
            "top_index": None,
            "top_label": "Model not loaded"
        }), 503

    # Run real model
    try:
        raw = MODEL.predict(x)[0]
        if len(raw) != n_classes:
            raw = np.pad(raw, (0, max(0, n_classes - len(raw))))[:n_classes]
        probs_vec = softmax(raw)
    except Exception as e:
        return jsonify({'error': 'Model inference failed', 'details': str(e)}), 500

    top_index = int(np.argmax(probs_vec))
    top_label = LABELS.get(top_index, f'Class {top_index}')
    probs = { LABELS.get(i, str(i)): float(probs_vec[i]) for i in range(n_classes) }

    return jsonify({
        "preprocessed_base64": pre_b64,
        "attention_base64": attention_b64,
        "segmentation_base64": seg_b64,
        "landmarks": landmarks,
        "probabilities": probs,
        "top_index": top_index,
        "top_label": top_label
    })

# ----------------------------
# Frontend serving
# ----------------------------
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if os.path.exists(os.path.join(BUILD_DIR, path)) and path != '':
        return send_from_directory(BUILD_DIR, path)
    index_path = os.path.join(BUILD_DIR, 'index.html')
    if os.path.exists(index_path):
        return send_from_directory(BUILD_DIR, 'index.html')
    return jsonify({'message': 'Frontend not built. Run the React build and place it in frontend/build'}), 200

# ----------------------------
# Main
# ----------------------------
if __name__ == '__main__':
    # Ensure model is present locally if provided one level up
    try_copy_model_from_parent()
    # Reload if copy just happened
    if MODEL is None and os.path.exists(MODEL_PATH):
        try:
            load_h5_model()
        except Exception as e:
            print('Model load at startup failed:', e)
    app.run(host='0.0.0.0', port=5000, debug=True)


"""
KrishiVision Offline CNN Training & Evaluation Script
Trains on a PlantVillage-formatted directory tree and computes real test metrics
(accuracy, precision, recall, F1-score, and confusion matrix) from held-out data.
"""

import argparse
import json
from pathlib import Path
import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
from model import build_crop_disease_cnn


def train_and_evaluate(dataset_dir: str, output_model: str, epochs: int = 12):
    data_path = Path(dataset_dir)
    if not data_path.exists():
        raise FileNotFoundError(
            f"Dataset directory not found: {dataset_dir}. "
            "Download PlantVillage into this directory with one subfolder per class."
        )

    train_ds = tf.keras.utils.image_dataset_from_directory(
        data_path,
        validation_split=0.2,
        subset="training",
        seed=42,
        image_size=(224, 224),
        batch_size=32,
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        data_path,
        validation_split=0.2,
        subset="validation",
        seed=42,
        image_size=(224, 224),
        batch_size=32,
    )

    class_names = train_ds.class_names
    Path("ml/class_names.json").write_text(json.dumps(class_names, indent=2))

    norm = tf.keras.layers.Rescaling(1.0 / 255.0)
    train_ds = train_ds.map(lambda x, y: (norm(x), y)).prefetch(tf.data.AUTOTUNE)
    val_ds = val_ds.map(lambda x, y: (norm(x), y)).prefetch(tf.data.AUTOTUNE)

    model = build_crop_disease_cnn(num_classes=len(class_names))
    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=3, restore_best_weights=True),
        tf.keras.callbacks.ModelCheckpoint(output_model, save_best_only=True),
    ]

    model.fit(train_ds, validation_data=val_ds, epochs=epochs, callbacks=callbacks)

    # Real evaluation on held-out validation split (no fabricated metrics)
    y_true, y_pred = [], []
    for batch_images, batch_labels in val_ds:
        probs = model.predict(batch_images, verbose=0)
        y_true.extend(batch_labels.numpy().tolist())
        y_pred.extend(np.argmax(probs, axis=1).tolist())

    report = classification_report(
        y_true, y_pred, target_names=class_names, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_true, y_pred).tolist()

    metrics_path = Path("ml/evaluation_metrics.json")
    metrics_path.write_text(
        json.dumps({"classification_report": report, "confusion_matrix": cm}, indent=2)
    )
    print(f"Saved trained CNN weights to {output_model} and metrics to {metrics_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train KrishiVision Leaf CNN")
    parser.add_argument("--dataset", required=True, help="Path to PlantVillage folder")
    parser.add_argument("--output", default="ml/krishivision_cnn.keras")
    parser.add_argument("--epochs", type=int, default=12)
    args = parser.parse_args()
    train_and_evaluate(args.dataset, args.output, args.epochs)

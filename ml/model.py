"""
KrishiVision Convolutional Neural Network (CNN) Architecture
Modular MobileNetV2 transfer-learning classifier for PlantVillage leaf classes.
"""

import tensorflow as tf
from tensorflow.keras import layers, models


def build_crop_disease_cnn(num_classes: int, input_shape=(224, 224, 3)) -> tf.keras.Model:
    """Build a transfer-learning CNN with MobileNetV2 backbone."""
    base_model = tf.keras.applications.MobileNetV2(
        input_shape=input_shape,
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    inputs = layers.Input(shape=input_shape)
    x = layers.RandomFlip("horizontal")(inputs)
    x = layers.RandomRotation(0.1)(x)
    x = layers.RandomZoom(0.1)(x)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x * 255.0)
    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation="softmax")(x)

    model = models.Model(inputs, outputs, name="KrishiVision_LeafCNN")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model

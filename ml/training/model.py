"""MobileNetV2 model for 8-class crop disease classification."""

import tensorflow as tf


IMAGE_SIZE = (224, 224)
NUM_CLASSES = 8


def build_model(num_classes=NUM_CLASSES):
    """Build and compile a MobileNetV2 transfer-learning model."""

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3),
        include_top=False,
        weights="imagenet",
    )

    # Freeze pretrained layers for initial training.
    base_model.trainable = False

    inputs = tf.keras.Input(
        shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3),
        name="leaf_image",
    )

    # Dataset pipeline already normalizes images to [0, 1].
    # MobileNetV2 expects preprocessing to [-1, 1].
    x = tf.keras.layers.Rescaling(
        scale=2.0,
        offset=-1.0,
        name="mobilenet_preprocessing",
    )(inputs)

    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)

    outputs = tf.keras.layers.Dense(
        num_classes,
        activation="softmax",
        name="disease_probabilities",
    )(x)

    model = tf.keras.Model(
        inputs=inputs,
        outputs=outputs,
        name="cropcare_mobilenetv2",
    )

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    return model

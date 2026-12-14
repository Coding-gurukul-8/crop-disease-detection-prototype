"""Train and evaluate the CropCare MobileNetV2 model."""

import json
from pathlib import Path

import tensorflow as tf

from ml.preprocessing.dataset_pipeline import build_datasets
from ml.preprocessing.augmentation import get_augmentation_pipeline
from ml.preprocessing.class_weights import compute_class_weights
from ml.training.model import build_model


ROOT = Path(__file__).resolve().parents[2]

DATASET_DIR = Path(
    __import__("os").environ.get(
        "CROPCARE_DATASET_DIR",
        ROOT / "ml" / "dataset" / "split"
    )
)

MODEL_DIR = ROOT / "ml" / "models"
MODEL_PATH = MODEL_DIR / "crop_disease_model.keras"
CLASS_NAMES_PATH = MODEL_DIR / "class_names.json"

EPOCHS = 15
BATCH_SIZE = 32


def main():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    if not DATASET_DIR.is_dir():
        raise FileNotFoundError(
            f"Dataset not found: {DATASET_DIR}"
        )

    train_ds, val_ds, test_ds, class_names = build_datasets(
        split_dir=str(DATASET_DIR),
        image_size=(224, 224),
        batch_size=BATCH_SIZE,
        cache_to_disk=False,
    )

    if len(class_names) != 8:
        raise ValueError(
            f"Expected 8 classes, found {len(class_names)}"
        )

    print("\nClasses:")
    for name in class_names:
        print("-", name)

    weights = compute_class_weights(
        DATASET_DIR / "train",
        class_names,
    )

    augmentation = get_augmentation_pipeline()

    train_ds = train_ds.map(
        lambda images, labels: (
            augmentation(images, training=True),
            labels,
        ),
        num_parallel_calls=tf.data.AUTOTUNE,
    )

    model = build_model(num_classes=len(class_names))
    model.summary()

    callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=4,
            restore_best_weights=True,
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(MODEL_PATH),
            monitor="val_loss",
            save_best_only=True,
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.2,
            patience=2,
            min_lr=1e-6,
        ),
    ]

    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=EPOCHS,
        class_weight=weights,
        callbacks=callbacks,
    )

    model.save(MODEL_PATH)

    with CLASS_NAMES_PATH.open("w", encoding="utf-8") as file:
        json.dump(class_names, file, indent=2)

    print("\nEvaluating on the test dataset...")
    results = model.evaluate(test_ds, return_dict=True)

    print("\nTest results:")
    for metric, value in results.items():
        print(f"{metric}: {value:.4f}")

    print("\nSaved model:", MODEL_PATH)
    print("Saved class names:", CLASS_NAMES_PATH)


if __name__ == "__main__":
    main()

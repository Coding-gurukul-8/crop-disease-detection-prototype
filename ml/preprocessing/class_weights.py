"""Calculate balanced class weights from the training directory."""

from pathlib import Path


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp"}


def compute_class_weights(train_dir, class_names):
    """
    Calculate balanced class weights.

    Formula:
        total_images / (number_of_classes * images_in_class)

    Returns:
        Dictionary mapping class index to its weight.
    """
    train_dir = Path(train_dir)

    if not train_dir.is_dir():
        raise FileNotFoundError(
            f"Training directory not found: {train_dir}"
        )

    if not class_names:
        raise ValueError("class_names cannot be empty.")

    total_images = 0
    counts = {}

    for index, class_name in enumerate(class_names):
        class_dir = train_dir / class_name

        if not class_dir.is_dir():
            raise FileNotFoundError(
                f"Class directory not found: {class_dir}"
            )

        count = sum(
            1 for file in class_dir.rglob("*")
            if file.is_file()
            and file.suffix.lower() in IMAGE_EXTENSIONS
        )

        if count == 0:
            raise ValueError(
                f"No training images found for {class_name}"
            )

        counts[index] = count
        total_images += count

    number_of_classes = len(class_names)

    weights = {
        index: total_images / (number_of_classes * count)
        for index, count in counts.items()
    }

    print("Training image counts and class weights:")

    for index, class_name in enumerate(class_names):
        print(
            f"{class_name}: "
            f"{counts[index]} images, "
            f"weight={weights[index]:.4f}"
        )

    return weights

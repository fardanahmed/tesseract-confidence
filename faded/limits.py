"""Puts grain on the faded page and treats it. Called by limits.js. Grain of size 2 is one value for every 2 x 2 pixels."""

import json

import cv2
import numpy as np
from PIL import Image, ImageFilter

page = cv2.imread("pages/no grain.png", cv2.IMREAD_GRAYSCALE).astype(np.float32)
high, wide = page.shape
FIXES = {
    "nothing": lambda img: img,
    "Gaussian blur 5": lambda img: cv2.GaussianBlur(img, (5, 5), 0),
    "Gaussian blur 9": lambda img: cv2.GaussianBlur(img, (9, 9), 0),
    "Gaussian blur 13": lambda img: cv2.GaussianBlur(img, (13, 13), 0),
    "denoised, h=40": lambda img: cv2.fastNlMeansDenoising(img, h=40),
    "bilateral filter": lambda img: cv2.bilateralFilter(img, 5, 75, 75),
    "Pillow GaussianBlur(1)": lambda img: np.asarray(Image.fromarray(img).filter(ImageFilter.GaussianBlur(1))),
}
jobs = []
for size in (1, 2, 3):
    for grain in (0, 6, 12, 18, 30) if size == 1 else (6, 18):
        noise = np.random.default_rng(1).normal(0, grain, (-(-high // size), -(-wide // size))).astype(np.float32)
        noise = np.kron(noise, np.ones((size, size), np.float32))[:high, :wide]
        img = np.clip(page + noise, 0, 255).round().astype(np.uint8)
        for fix, how in FIXES.items():
            file = f"grain {grain} size {size}, {fix}.png"
            cv2.imwrite(f"pages/{file}", how(img))
            jobs.append({"grain": grain, "size": size, "fix": fix, "file": file})
print(json.dumps(jobs))

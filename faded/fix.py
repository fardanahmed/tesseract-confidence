"""Treat pages the way people advise, before Tesseract reads them: python fix.py

The list was written down before any result was seen. It comes from Tesseract's own guide
(https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html) and from the answers to the most read question about it
(https://stackoverflow.com/questions/9480013), with the numbers given there.
"""

import json
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).parent
PAGES = HERE.parent / "pages"  # made by run.js
BLACK_WHITE = cv2.THRESH_BINARY + cv2.THRESH_OTSU


def bigger(img):
    return cv2.resize(img, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC)


def sharpen(img, radius=6.8, amount=2.69):
    return cv2.addWeighted(img, 1 + amount, cv2.GaussianBlur(img, (0, 0), radius), -amount, 0)


def otsu(img):
    return cv2.threshold(img, 0, 255, BLACK_WHITE)[1]


def gauss(img):
    return cv2.GaussianBlur(img, (5, 5), 0)


def median(img):
    return cv2.medianBlur(img, 3)


def bilateral(img):
    return cv2.bilateralFilter(img, 5, 75, 75)


def dilate_erode(img):
    one = np.ones((1, 1), np.uint8)
    return cv2.erode(cv2.dilate(img, one), one)


FIXES = {
    "nothing": lambda img: img,
    "1.5 times as big": bigger,
    "1.5 times as big, sharpened": lambda img: sharpen(bigger(img)),
    "contrast stretched": lambda img: cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX),
    "Gaussian blur": gauss,
    "median blur": median,
    "bilateral filter": bilateral,
    "denoised": lambda img: cv2.fastNlMeansDenoising(img, h=10),
    "black and white": otsu,
    "Gaussian blur, black and white": lambda img: otsu(gauss(img)),
    "median blur, black and white": lambda img: otsu(median(img)),
    "bilateral filter, black and white": lambda img: otsu(bilateral(img)),
    "Gaussian blur, black and white by area": lambda img: cv2.adaptiveThreshold(
        gauss(img), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2
    ),
}

if __name__ == "__main__":
    jobs = []
    for way in ("faded print", "phone picture", "clean print"):
        for kind in ("story", "values"):
            for page in (0, 1) if way != "clean print" else (0,):
                name = f"{way} {kind} {page}"
                file = next(p for p in PAGES.glob(f"{name}.*") if p.suffix in (".png", ".jpg"))
                img = cv2.imread(str(file), cv2.IMREAD_GRAYSCALE)
                assert np.array_equal(dilate_erode(img), img)  # much copied, changes no pixel
                for fix, how in FIXES.items():
                    out = HERE / "pages" / f"{name}, {fix}.png"
                    out.parent.mkdir(exist_ok=True)
                    done = how(img)
                    cv2.imwrite(str(out), done)
                    jobs.append({"way": way, "kind": kind, "page": page, "fix": fix, "file": out.name, "scale": done.shape[1] / img.shape[1]})
    (HERE / "pages" / "jobs.json").write_text(json.dumps(jobs), encoding="utf8")
    print(len(jobs), "pictures")

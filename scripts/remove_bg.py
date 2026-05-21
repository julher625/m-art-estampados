#!/usr/bin/env python3
"""
Extrae frames del video, elimina el fondo negro desde los bordes (magic wand style)
y reensambla como WebM con alpha.
"""

import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

INPUT  = "/home/julher625/Escritorio/Dev/m-art/images/Brindando_con_mug_estática_202605202253.mp4"
OUTPUT = "/home/julher625/Escritorio/Dev/m-art/public/images/mug.webm"
RAW_DIR   = "/tmp/mug_raw"
ALPHA_DIR = "/tmp/mug_alpha"
TOLERANCE = 28   # máximo brillo para considerar pixel como "negro"
FEATHER   = 3    # radio de suavizado en el borde (px)

# ── Helpers ──────────────────────────────────────────────────────────────────

def extract_frames():
    os.makedirs(RAW_DIR, exist_ok=True)
    print("Extrayendo frames...")
    r = subprocess.run(
        ["ffmpeg", "-y", "-i", INPUT, os.path.join(RAW_DIR, "frame_%04d.png")],
        capture_output=True, text=True
    )
    if r.returncode != 0:
        print(r.stderr[-1000:]); sys.exit(1)
    frames = sorted(f for f in os.listdir(RAW_DIR) if f.endswith(".png"))
    print(f"  {len(frames)} frames extraídos")
    return frames

def process_frame(in_path: str, out_path: str):
    img = Image.open(in_path).convert("RGB")
    w, h = img.size
    arr  = np.array(img, dtype=np.uint8)

    # ── 1. Máscara de pixels "oscuros" (candidatos a fondo) ──────────────────
    lum = arr.max(axis=2)            # max(R,G,B) como luminancia
    dark = lum <= TOLERANCE          # True donde puede ser fondo

    # ── 2. Flood-fill desde TODOS los bordes (magic wand) ────────────────────
    # Usamos una imagen de trabajo RGBA con color marcador para el fondo
    work  = img.convert("RGBA")
    MARK  = (0, 255, 128, 255)       # verde fosforescente = fondo marcado

    # Semillas: pixels oscuros a lo largo de todos los bordes
    seeds = []
    for x in range(w):
        if dark[0, x]:     seeds.append((x, 0))
        if dark[h-1, x]:   seeds.append((x, h-1))
    for y in range(1, h-1):
        if dark[y, 0]:     seeds.append((0, y))
        if dark[y, w-1]:   seeds.append((w-1, y))

    # Flood fill: solo llamamos si el pixel aún no fue marcado
    for seed in seeds:
        if work.getpixel(seed) != MARK:
            ImageDraw.floodfill(work, seed, MARK, thresh=TOLERANCE)

    # ── 3. Máscara alpha ─────────────────────────────────────────────────────
    wa = np.array(work)
    is_bg = (wa[:,:,0] == 0) & (wa[:,:,1] == 255) & (wa[:,:,2] == 128)

    # Suavizado de bordes (feathering)
    bg_pil    = Image.fromarray((is_bg * 255).astype(np.uint8), "L")
    bg_blur   = bg_pil.filter(ImageFilter.GaussianBlur(radius=FEATHER))
    bg_b_arr  = np.array(bg_blur, dtype=np.int32)
    alpha     = np.clip(255 - bg_b_arr, 0, 255).astype(np.uint8)

    # ── 4. Guardar RGBA ───────────────────────────────────────────────────────
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:,:,:3] = arr
    rgba[:,:,3]  = alpha
    Image.fromarray(rgba, "RGBA").save(out_path, "PNG", compress_level=1)

def assemble_webm(frames_dir: str, output: str, fps: int = 24):
    print("Ensamblando WebM con alpha...")
    r = subprocess.run([
        "ffmpeg", "-y",
        "-framerate", str(fps),
        "-i", os.path.join(frames_dir, "frame_%04d.png"),
        "-c:v", "libvpx-vp9",
        "-pix_fmt", "yuva420p",
        "-b:v", "0", "-crf", "30",
        "-auto-alt-ref", "0",
        "-an",
        output
    ], capture_output=True, text=True)
    if r.returncode != 0:
        print("ffmpeg error:", r.stderr[-1000:]); sys.exit(1)
    size = os.path.getsize(output) / 1024
    print(f"  {output}  ({size:.0f} KB)")

# ── Main ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    os.makedirs(ALPHA_DIR, exist_ok=True)

    frames = extract_frames()
    total  = len(frames)

    print(f"Procesando {total} frames (flood-fill magic wand)...")
    for i, fname in enumerate(frames):
        process_frame(
            os.path.join(RAW_DIR, fname),
            os.path.join(ALPHA_DIR, fname)
        )
        if (i + 1) % 24 == 0 or (i + 1) == total:
            print(f"  {i+1}/{total}")

    assemble_webm(ALPHA_DIR, OUTPUT)
    print("Listo!")

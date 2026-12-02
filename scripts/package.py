#!/usr/bin/env python3
"""
Package script for TapeStream Modern Stock Ticker Chrome Extension.
Creates a clean, production-ready ZIP file for the Chrome Web Store.
"""

import os
import zipfile
import json

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(BASE_DIR, 'dist')

# Read version from manifest
manifest_path = os.path.join(BASE_DIR, 'manifest.json')
with open(manifest_path, 'r', encoding='utf-8') as f:
    manifest = json.load(f)

version = manifest.get('version', '1.0.0')
output_zip = os.path.join(DIST_DIR, f"tapestream-stock-ticker-v{version}.zip")

os.makedirs(DIST_DIR, exist_ok=True)

# Files and directories to include in Chrome Web Store bundle
INCLUDED_FILES = [
    'manifest.json',
    'background.js',
    'shared.js',
    'popup.html',
    'popup.css',
    'popup.js',
    'ticker.html',
    'ticker.css',
    'ticker.js'
]

INCLUDED_DIRS = [
    'icons'
]

print(f"Packaging TapeStream Stock Ticker v{version} for Chrome Web Store...")

with zipfile.ZipFile(output_zip, 'w', zipfile.ZIP_DEFLATED) as zipf:
    for filename in INCLUDED_FILES:
        filepath = os.path.join(BASE_DIR, filename)
        if os.path.exists(filepath):
            zipf.write(filepath, arcname=filename)
            print(f" + {filename}")
        else:
            print(f" ! WARNING: Missing required file: {filename}")

    for dirname in INCLUDED_DIRS:
        dirpath = os.path.join(BASE_DIR, dirname)
        if os.path.exists(dirpath):
            for root, _, files in os.walk(dirpath):
                for file in files:
                    full_p = os.path.join(root, file)
                    rel_p = os.path.relpath(full_p, BASE_DIR)
                    zipf.write(full_p, arcname=rel_p)
                    print(f" + {rel_p}")

size_kb = os.path.getsize(output_zip) / 1024
print(f"\nSuccessfully packaged into: {output_zip} ({size_kb:.1f} KB)")

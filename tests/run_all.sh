#!/bin/sh
# Spustí všetky testy Football 27 (python3 + playwright). Použitie: sh tests/run_all.sh
cd "$(dirname "$0")/.." && (python3 -m http.server 8765 >/dev/null 2>&1 &) && sleep 1
cd tests
echo "== 1. Obrazovky, balíčky, zápasy, odtlačok simulácie"; timeout 300 python3 smoke_snapshot.py
echo "== 2. Účet a cloud save"; timeout 200 python3 cloud_test.py 2>&1 | grep -v "Failed to load"
echo "== 3. Zápas: pauza, striedanie, taktika"; timeout 200 python3 match_test.py
echo "== 4. Online: dvaja hráči naživo"; timeout 250 python3 online_test.py
echo "== 5. Wow + ovládač + na šírku"; timeout 250 python3 wow_pad_test.py

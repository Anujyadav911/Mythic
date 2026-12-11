Mythic marble goddess animation preview

The initial green wireframe image assembles from small pieces, top to bottom, over 16 seconds. Then the completed full-color marble portrait fades in. Python generates the transparent wireframe from the source portrait.

This folder contains only the standalone animation and its artwork.

Run from the project root in PowerShell:

python -m http.server 8003 --bind 127.0.0.1 --directory .\mythic-preview

Then open http://127.0.0.1:8003/ . Stop the server with Ctrl+C.

Optional: regenerate the wireframe asset from the project root:
python .\mythic-preview\generate_wireframe.py

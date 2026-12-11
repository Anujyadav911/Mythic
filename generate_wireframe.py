"""Create a transparent emerald edge drawing for the goddess portrait."""

from pathlib import Path
from PIL import Image, ImageFilter

ASSETS = Path(__file__).resolve().parent / "assets"
source = Image.open(ASSETS / "goddess-source.png").convert("RGBA")
alpha = source.getchannel("A")
edges = source.convert("RGB").filter(ImageFilter.FIND_EDGES).convert("L").filter(ImageFilter.MaxFilter(3))

edge_values = edges.load()
alpha_values = alpha.load()
wireframe = Image.new("RGBA", source.size, (0, 0, 0, 0))
wire_pixels = wireframe.load()

for y in range(source.height):
    for x in range(source.width):
        strength = edge_values[x, y]
        source_alpha = alpha_values[x, y]
        if strength < 38 or source_alpha < 24:
            continue
        line_alpha = min(245, (strength - 38) * 5) * source_alpha // 255
        wire_pixels[x, y] = (137, 255, 231, line_alpha)

output = ASSETS / "goddess-wireframe.png"
wireframe.save(output, optimize=True)
print(f"Wrote {output}")

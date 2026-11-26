"""Import local artwork; originals stay untouched. Run again to refresh the gallery."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib
import json
import shutil
import sys

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(r'D:\projects\aigc\outputs')
destination = root / 'assets' / 'works'
destination.mkdir(parents=True, exist_ok=True)
works = []
series_counts = {}
for path in sorted(source.rglob('*')):
    if path.suffix.lower() not in {'.png', '.jpg', '.jpeg', '.webp'}:
        continue
    relative = path.relative_to(source)
    series = relative.parts[0] if len(relative.parts) > 1 else '未分类'
    ident = hashlib.sha256(str(relative).encode()).hexdigest()[:16]
    series_counts[series] = series_counts.get(series, 0) + 1
    with Image.open(path) as original:
        image = ImageOps.exif_transpose(original).convert('RGB')
        width, height = image.size
        image.thumbnail((1200, 1200))
        image.save(destination / f'{ident}.webp', 'WEBP', quality=86)
    shutil.copy2(path, destination / f'{ident}{path.suffix.lower()}')
    works.append(dict(id=ident, title=f'{series} · {series_counts[series]:02d}', series=series,
                      filename=path.name, variant=path.parent.name if path.parent.name != series else '',
                      width=width, height=height, thumb=f'assets/works/{ident}.webp',
                      src=f'assets/works/{ident}{path.suffix.lower()}'))
# Lead with landscape work; every source image remains available.
works.sort(key=lambda w: (w['series'] != '白垩光人物3', w['variant'] == 'base', w['id']))
(root / 'assets' / 'works.json').write_text(json.dumps(works, ensure_ascii=False), encoding='utf-8')
print(f'Imported {len(works)} artworks across {len(series_counts)} series.')

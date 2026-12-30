# Turns the renders in tools/out into the small pictures the site loads. usage: python3 tools/webp.py
import glob, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
for src, dst, q in (('card', 'cards', 88), ('ortho', 'scale', 86)):
    for f in glob.glob(f'{HERE}/out/{src}/*.png'):
        Image.open(f).save(f"{HERE}/../img/{dst}/{os.path.basename(f)[:-4]}.webp", quality=q, method=6, alpha_quality=90)

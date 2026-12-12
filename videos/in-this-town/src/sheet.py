# usage: python3 sheet.py out.jpg img1 img2 ...  -> contact sheet, each 320 px wide, time label from filename
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
w = 360; ims = [Image.open(f).convert('RGB').resize((w, int(w * 16 / 9))) for f in files]
cols = min(4, len(ims)); rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * (ims[0].height + 24)), 'black'); d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * w, (i // cols) * (im.height + 24)
    sheet.paste(im, (x, y)); d.text((x + 6, y + im.height + 4), f.rsplit('_', 1)[-1], fill='white')
sheet.save(out, quality=88)

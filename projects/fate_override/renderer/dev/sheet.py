# usage: python3 dev/sheet.py "f1,f2,..." out_prefix   -> renders previews and makes contact sheets of 6
import sys, subprocess, glob, os
from PIL import Image, ImageDraw
frames = sys.argv[1]; pre = sys.argv[2]
d = "/tmp/claude-0/s/668035487629/scratchpad/prev"
subprocess.run(["rm", "-rf", d]); 
r = subprocess.run(["node", "render.js", "../ep001/timeline.json", d, "preview", frames], capture_output=True, text=True)
print("\n".join(l for l in (r.stdout + r.stderr).splitlines() if "GL Driver" not in l)[-2000:])
fs = sorted(glob.glob(d + "/p_*.png"))
for i in range(0, len(fs), 6):
    ims = fs[i:i + 6]
    sheet = Image.new("RGB", (360 * len(ims), 660), "black")
    for j, f in enumerate(ims):
        sheet.paste(Image.open(f).resize((360, 640)), (j * 360, 20))
        n = int(os.path.basename(f)[2:7]); ImageDraw.Draw(sheet).text((j * 360 + 5, 2), f"{n} ({n/30:.2f}s)", fill="white")
    sheet.save(f"/tmp/claude-0/s/668035487629/scratchpad/{pre}_{i//6}.png")

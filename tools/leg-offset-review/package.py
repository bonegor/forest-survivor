"""Package the real-Game comparison PNGs without altering their pixels or cadence."""
from pathlib import Path
import argparse
import json
from PIL import Image, ImageDraw

p=argparse.ArgumentParser()
p.add_argument('hero')
a=p.parse_args()
root=Path(__file__).resolve().parents[2]/'output'/'leg-offset-review'/a.hero
samples=json.loads((root/'samples.json').read_text())
fps=json.loads((root/'coverage.json').read_text()).get('fps',30)
frames=[Image.open(root/'motion'/f"{s['frame']:04d}.png").convert('RGB') for s in samples]
duration=lambda n:[round((i+1)*100/fps)*10-round(i*100/fps)*10 for i in range(n)]
frames[0].save(root/'comparison.gif',save_all=True,append_images=frames[1:],duration=duration(len(frames)),loop=0,optimize=False)
for phase in ('right','left','diagonal','combat','crypt'):
    selected=[f for f,s in zip(frames,samples) if s['phase']==phase]
    if not selected:continue
    selected[0].save(root/f'{phase}.gif',save_all=True,append_images=selected[1:],duration=duration(len(selected)),loop=0,optimize=False)
    indices=sorted(set(round(i*(len(selected)-1)/15) for i in range(16)))
    w,h=selected[0].size
    sheet=Image.new('RGB',(w*2,(h+20)*((len(indices)+1)//2)),'#17202a')
    draw=ImageDraw.Draw(sheet)
    for cell,index in enumerate(indices):
        x,y=cell%2*w,cell//2*(h+20)
        draw.text((x+4,y+3),f'{phase} / {index/fps:.3f}s',fill='#eee3ce')
        sheet.paste(selected[index],(x,y+20))
    sheet.save(root/f'{phase}-sequence.png')
print(f'{a.hero}: packaged {len(frames)} timed frames at {fps} fps')

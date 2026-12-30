"""Render a silent 9:16 puzzle clip for a given UTC day, using only the local puzzle deck."""
import datetime as dt
import json
import math
import os
import subprocess
import sys
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

today = sys.argv[1] if len(sys.argv)>1 else dt.datetime.now(dt.timezone.utc).date().isoformat()
dt.date.fromisoformat(today)
out = Path(sys.argv[2] if len(sys.argv)>2 else 'dist/shorts')
out.mkdir(exist_ok=True, parents=True)
job = """
import {Chess} from 'chess.js'
import {puzzles} from './src/trainer.js'
const choices=puzzles(Number(process.argv[1].replaceAll('-','')))
for(const fen of choices){
 const game=new Chess(fen)
 const moves=game.moves({verbose:true}).filter(m=>m.san.endsWith('#'))
 if(moves.length!==1||moves[0].isEnPassant()||moves[0].isCastle?.()||moves[0].isKingsideCastle()||moves[0].isQueensideCastle())continue
 const board=game.board().flat().filter(Boolean)
 console.log(JSON.stringify({board,move:moves[0]}))
 break
}
"""
result = json.loads(subprocess.check_output(['node','--input-type=module','-e',job,today]))
move=result['move']
white=move['color']=='w'
gold='#edc683'
ivory='#ffefd4'
@lru_cache(None)
def face(size,style='DejaVuSans'):
    return ImageFont.truetype(os.path.join(os.environ.get('FONT_DIR','/usr/share/fonts/truetype/dejavu'),style+'.ttf'),size)
def label(draw,y,text,n,colour=ivory,style='DejaVuSans'):
    draw.text((540,y),text,fill=colour,font=face(n,style),anchor='mm')
def coord(square):
    x,y=ord(square[0])-97,8-int(square[1])
    if not white:x,y=7-x,7-y
    return 148+112*x,535+112*y
def piece(draw,kind,colour,pos):
    x,y=pos
    glyph='♚♛♜♝♞♟'['kqrbnp'.index(kind)]
    draw.text((x+2,y+5),glyph,font=face(105),fill='#75502d',anchor='mm')
    draw.text((x,y),glyph,font=face(105),fill='#fffaeb' if colour=='w' else '#152021',anchor='mm',stroke_width=3,stroke_fill='#1b2021')
back=Image.new('RGB',(1080,1920),'#101716')
d=ImageDraw.Draw(back)
for y in range(1920):
    v=math.sin(math.pi*y/1920)
    d.line((0,y,1080,y),fill=tuple(int(c+v*k) for c,k in [(13,25),(21,35),(20,26)]))
label(d,160,'P L A Y V E R S E     C H E S S',32,gold,'DejaVuSans-Bold')
label(d,280,'Find mate in one',85,ivory,'DejaVuSerif')
label(d,385,('White' if white else 'Black')+' to move',46,gold)
d.rounded_rectangle((62,449,1018,1405),24,fill='#39281e',outline=gold,width=3)
for x in range(8):
    for y in range(8):
        px,py=92+112*x,479+112*y
        d.rectangle((px,py,px+111,py+111),fill=('#f4d8a6','#ad7146')[(x+y)%2])
    d.text((148+x*112,1389),('abcdefgh' if white else 'hgfedcba')[x],fill=gold,font=face(19),anchor='mm')
    d.text((77,535+x*112),('87654321' if white else '12345678')[x],fill=gold,font=face(19),anchor='mm')
for p in result['board']:
    if p['square'] not in [move['from'],move['to']]:
        piece(d,p['type'],p['color'],coord(p['square']))
a,b=coord(move['from']),coord(move['to'])
fps=24
dest=out/('Playverse-'+today+'.mp4')
ff=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(fps),'-i','-','-an','-vcodec','libx264','-threads','3','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(dest)],stdin=subprocess.PIPE)
for tick in range(20*fps):
    t=tick/fps
    im=back.copy()
    d=ImageDraw.Draw(im)
    u=min(1,max(0,(t-13)/0.65))
    u=u*u*(3-2*u)
    if t>=13:
        for x,y in (a,b):d.rectangle((x-55,y-55,x+55,y+55),fill='#c5cc79')
    if u<1 and move.get('captured'):piece(d,move['captured'],'b' if white else 'w',b)
    piece(d,(move.get('promotion') if u==1 else None) or move['piece'],move['color'],(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u))
    if t<13:
        label(d,1515,'Can you spot it?' if t<3 else str(math.ceil(13-t))+' s',62,ivory,'DejaVuSans-Bold')
        d.rounded_rectangle((205,1610,875,1625),7,fill='#41534b')
        d.rounded_rectangle((205,1610,205+670*min(1,(13-t)/10),1625),7,fill=gold)
    else:
        label(d,1510,move['san']+'   •   Checkmate',61,gold,'DejaVuSans-Bold')
        label(d,1625,'Try the next five on Playverse',42)
        label(d,1700,'playverse.minty-12-shar.workers.dev',35,gold)
    ff.stdin.write(im.tobytes())
ff.stdin.close()
if ff.wait():sys.exit('ffmpeg failed')
print(dest,move['san'])

import json, math, subprocess, os
from pathlib import Path

root=Path('/Users/mac/Documents/ChatGPT/ucan/apps/wellbeing-operations')
voice=root/'media/voice'; shots=root/'media/shots'; out=root/'media/frames'
out.mkdir(exist_ok=True)
W,H=1920,1080

scenes=[
 ('intro','home'),('product','home'),('ip','home'),('chat','home'),
 ('garden','garden'),('relax','relax'),('workbench','workbench'),('closing','home')]

durations={}
for name,_ in scenes:
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(voice/f'{name}.wav')]).strip())
    durations[name]=d

total=sum(durations.values())+1.2
fps=30
frames=int(total*fps)
t=0
timeline=[]
for i,(name,shot) in enumerate(scenes):
    d=durations[name]
    timeline.append({'name':name,'shot':shot,'start':t,'end':t+d})
    t+=d

def subdur(name):
    return durations[name]

# Pre-render masks: ken burns zoompan per scene segment from source screenshots scaled to 1920x1080.
# We'll render each scene's video separately then concat, and finally add per-scene narration audio.
for name,shot in scenes:
    src=shots/f'{shot}.png'
    seg=out/f'{name}.mp4'
    # zoompan: 1.02 -> 1.08 over segment; slight pan alternating direction
    d=math.ceil((subdur(name)+0.3)*fps)
    zoom='min(1.04+0.03*on/{frames},1.09)'.format(frames=d)
    x='(iw-iw/zoom)/2+{amp}*(iw/64)*sin(PI*on/{frames})'.format(amp=(1 if name in ('garden','workbench','ip') else -1),frames=d)
    y='(ih-ih/zoom)/2-{amp}*(ih/80)*sin(PI*on/{frames})'.format(amp=(1 if name in ('relax','garden') else 0.6),frames=d)
    vf=f"scale={W*2}:{H*2},zoompan=z='{zoom}':x='{x}':y='{y}':d={d}:s={W}x{H}:fps={fps},format=yuv420p"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(src),'-vf',vf,'-t',f'{subdur(name)+0.3:.3f}','-r',str(fps),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',str(seg)],check=True)

parts=[]
for name,_ in scenes:
    parts.append(str(out/f'{name}.mp4'))
concat=out/'concat.txt'
concat.write_text('\n'.join(f"file '{p}'" for p in parts))
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(concat),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',str(out/'video.mp4')],check=True)

# audio: narration sequence with 0.25s gaps, ending 0.8s
inputs=[];filters=[]
for i,(name,_) in enumerate(scenes):
    inputs+=['-i',str(voice/f'{name}.wav')]
    filters.append(f"[{i}:a]aresample=48000,apad=pad_dur=0.25[a{i}]")
filters.append(''.join(f"[a{i}]" for i in range(len(scenes)))+'concat=n='+str(len(scenes))+':v=0:a=1,apad=pad_dur=0.8[out]')
subprocess.run(['ffmpeg','-y','-loglevel','error',*inputs,'-filter_complex',';'.join(filters),'-map','[out]','-ar','48000','-ac','2','-c:a','pcm_s16le',str(out/'voice.wav')],check=True)

subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(out/'video.mp4'),'-i',str(out/'voice.wav'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-shortest',str(root/'docs/心安护航-演示视频.mp4')],check=True)
print('total',total)

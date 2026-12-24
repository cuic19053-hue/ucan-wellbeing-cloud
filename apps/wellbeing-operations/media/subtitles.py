import json, subprocess
from pathlib import Path

root=Path('/Users/mac/Documents/ChatGPT/ucan/apps/wellbeing-operations')
voice=root/'media/voice'
scenes=['intro','product','ip','chat','garden','relax','workbench','closing']
subs={}
t=0.0
for name in scenes:
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(voice/f'{name}.wav')]).strip())
    subs[name]=[t,t+d]
    t+=d

texts={
'intro':'联通连接了千家万户，也应该有人，关心那些让连接发生的人。',
'product':'心安护航，是联通员工自己的心理关爱台。',
'ip':'联小暖，会看着你的眼睛，听你把话说完。',
'chat':'有委屈，先说给我听。有压力，我们慢慢拆开看。',
'garden':'心情花园记录今天的信号，把情绪种成可以被看见的样子。',
'relax':'一分钟呼吸和真实的自然声，让紧绷的人先落地。',
'workbench':'关怀工作台只看匿名的聚合信号。任何帮助，都要员工确认后才发生。',
'closing':'心安护航，让连接千家万户的人，也被温柔看见。'}

def ts(x):
    h=int(x//3600); m=int(x%3600//60); s=int(x%60); ms=int(round(x%1*1000))
    return f'{h:02}:{m:02}:{s:02},{ms:03}'

srt=[]
for name in scenes:
    a,b=subs[name]
    srt.append(f"{len(srt)+1}\n{ts(a)} --> {ts(b)}\n{texts[name]}\n")
(root/'media/demo.srt').write_text('\n'.join(srt),encoding='utf-8')

subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(root/'docs/心安护航-演示视频.mp4'),'-vf',f"subtitles='media/demo.srt':force_style='FontName=Noto Sans SC,FontSize=13,PrimaryColour=&H00FFFFFF,OutlineColour=&H00203346,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV=54'","-c:v","libx264","-preset","veryfast","-crf","20","-c:a","copy",str(root/'docs/心安护航-演示视频-字幕版.mp4')],check=True)
print('done')

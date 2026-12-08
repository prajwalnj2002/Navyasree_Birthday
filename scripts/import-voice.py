"""Puts the host's recorded MP3 files (public/audio/host/<clip>.mp3) into the site: finds where each subtitle line
starts, reads mouth cues from the sound and writes src/data/voice/<clip>.json. The MP3s themselves are never changed.
Needs: pip install soundfile numpy, ffmpeg on PATH, and Rhubarb Lip Sync 1.13.0 unzipped into scripts/.voice-tools/
(github.com/DanielSWolf/rhubarb-lip-sync/releases). The spoken lines are in scripts/host-script.json.
Run from the project root:  python scripts/import-voice.py [clip ...]
"""
import json,subprocess,os,sys,glob,numpy as np,soundfile as sf
def gate(cues, audio, sr, duration):
    """Force the mouth shut wherever the recording is silent for 100 ms or more."""
    step = 0.01
    n = int(duration / step) + 1
    shape = [[v for s, v in cues if s <= i * step + 1e-6][-1] for i in range(n)]
    quiet = [float(np.sqrt(np.mean(audio[int(i*step*sr):int((i*step+0.02)*sr)] ** 2))) < 0.006 if int(i*step*sr) < len(audio) else True for i in range(n)]
    i = 0
    while i < n:
        j = i
        while j < n and quiet[j]: j += 1
        if j - i >= 10: shape[i:j] = ["X"] * (j - i)
        i = max(j, i + 1)
    out = []
    for i, v in enumerate(shape):
        if not out or out[-1][1] != v: out.append([round(i * step, 2), v])
    return out

TOOLS='scripts/.voice-tools'
RHUBARB=next(p for p in glob.glob(TOOLS+'/**/rhubarb*',recursive=True) if os.path.basename(p) in ('rhubarb','rhubarb.exe'))
SRC='public/audio/host';OUT='src/data/voice';WORK=TOOLS+'/work';os.makedirs(WORK,exist_ok=True)
SCRIPT=json.load(open('scripts/host-script.json',encoding='utf-8'))

def pauses(a,sr):
    """Every quiet stretch of 90 ms or more inside the speech, as (start, end) in seconds, plus where speech begins."""
    hop=int(.01*sr);rms=np.array([np.sqrt(np.mean(a[i:i+2*hop]**2)) for i in range(0,len(a)-2*hop,hop)])
    quiet=rms<max(0.004,0.03*np.percentile(rms,95));loud=np.flatnonzero(~quiet);first,last=loud[0],loud[-1]
    out=[];i=first
    while i<=last:
        j=i
        while j<=last and quiet[j]: j+=1
        if j-i>=9: out.append((i*.01,j*.01))
        i=max(j,i+1)
    return out,first*.01,last*.01+.02

def split(lines,gaps,begin,end):
    """Chooses the pauses that separate the lines: long ones, close to where the line lengths say they should be."""
    weight=np.array([len(x)+14*sum(x.count(c) for c in ',:…?') for x in lines],float)
    want=begin+(end-begin)*np.cumsum(weight)[:-1]/weight.sum()
    best={(0,-1):(0.0,[])}
    for k,w in enumerate(want):
        nxt={}
        for (n,last),(score,path) in best.items():
            if n!=k: continue
            for g in range(last+1,len(gaps)):
                s,e=gaps[g];v=score+3.0*min(e-s,1.0)-abs((s+e)/2-w)*0.9
                if (k+1,g) not in nxt or v>nxt[(k+1,g)][0]: nxt[(k+1,g)]=(v,path+[g])
        assert nxt,'not enough pauses in the recording for the number of lines';best=nxt
    return [gaps[g] for g in max(best.values())[1]]

for key,lines in SCRIPT.items():
    if sys.argv[1:] and key not in sys.argv[1:]: continue
    mp3=f'{SRC}/{key}.mp3'
    if not os.path.exists(mp3): print(key,'- no',mp3,'yet, left as it is');continue
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',mp3,'-ac','1','-ar','24000','-c:a','pcm_s16le',f'{WORK}/{key}.wav'],check=True)
    a,sr=sf.read(f'{WORK}/{key}.wav',dtype='float32');duration=len(a)/sr
    gaps,begin,end=pauses(a,sr);cut=split(lines,gaps,begin,end) if len(lines)>1 else []
    starts=[begin]+[e for _,e in cut];ends=[s for s,_ in cut]+[end]
    open(f'{WORK}/{key}.txt','w',encoding='utf-8').write(' '.join(lines))
    subprocess.run([RHUBARB,'-q','-f','json','--extendedShapes','GHX','-d',f'{WORK}/{key}.txt','-o',f'{WORK}/{key}.cues.json',f'{WORK}/{key}.wav'],check=True)
    c=json.load(open(f'{WORK}/{key}.cues.json'))['mouthCues']
    json.dump({'duration':round(duration,3),'sentences':[{'text':t,'start':round(float(s),3),'end':round(float(e),3)} for t,s,e in zip(lines,starts,ends)],
        'cues':gate([[x['start'],x['value']] for x in c],a,sr,duration),'audio':f'/audio/host/{key}.mp3'},open(f'{OUT}/{key}.json','w',encoding='utf-8'),separators=(',',':'),ensure_ascii=False)
    print(key,round(duration,1),'lines start at',[round(float(s),2) for s in starts])

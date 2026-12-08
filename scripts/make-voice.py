"""Regenerates the host's narration and lip-sync cues into src/data/voice/ (free, offline, no API key).
Needs: pip install kokoro-onnx soundfile numpy, plus ffmpeg (a build that includes the rubberband filter) on PATH.
Download into scripts/.voice-tools/ :
  kokoro-v1.0.onnx and voices-v1.0.bin  (github.com/thewh1teagle/kokoro-onnx/releases, model-files-v1.0)
  Rhubarb Lip Sync 1.13.0 for your OS, unzipped there  (github.com/DanielSWolf/rhubarb-lip-sync/releases)
Run from the project root:  python scripts/make-voice.py
"""
import json,re,base64,subprocess,os,sys,glob,numpy as np,soundfile as sf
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

if '--replace-recorded-voice' not in sys.argv:
    sys.exit('The site now uses recorded MP3 files (see scripts/import-voice.py). This older generator would replace them.\nRun with --replace-recorded-voice only if that is what you want.')
sys.argv.remove('--replace-recorded-voice')
from kokoro_onnx import Kokoro
TOOLS='scripts/.voice-tools'
RHUBARB=next(p for p in glob.glob(TOOLS+'/**/rhubarb*',recursive=True) if os.path.basename(p) in ('rhubarb','rhubarb.exe'))
OUT='src/data/voice'
k=Kokoro(TOOLS+'/kokoro-v1.0.onnx',TOOLS+'/voices-v1.0.bin')
tk=k.tokenizer
# Written the way people talk. A sentence may be (text, speed, pause after it) to change its delivery.
L={
 'welcome':[("Hey, Navyasree!",1.02,0.45),("Before we begin, just one small thing…",0.92,0.85),("Put on your earphones, if you have them.",0.98,0.4),
  ("It'll make this little celebration even more special!",1.04,0.6),("Alright then… let's get started!",1.0,0.8),
  ("Oh, and the music and my voice have their own sliders, under the Music button, top right.",1.0,0.55),
  ("Whenever you're ready, just click Continue the Celebration.",0.96,0.3)],
 'birthday':[("Hey, Navyasree!",1.04,0.35),("Wishing you the happiest birthday!",1.05,0.55),
  ("I hope your special day is filled with beautiful smiles, lots of happiness, and all the little things that make you smile.",0.95,0.5),
  ("And honestly? You deserve every bit of it.",0.92,0.3)],
 'childhood':[("Okay, let's go back to where it all began.",0.97,0.45),("Little you, little moments… so many reasons to smile.",0.92,0.3)],
 'growing':[("And look at you, growing up!",1.04,0.4),("A little more confident in every picture.",0.97,0.3)],
 'portraits':[("Now these, I really like.",1.0,0.45),("Every photo's got its own little story.",0.95,0.3)],
 'celebrations':[("Festivals, happy faces, and lots of dressing up!",1.04,0.4),("Good days, these.",0.94,0.3)],
 'travel':[("And… off we go!",1.06,0.4),("New places, fresh air, and a few happy adventures.",1.0,0.3)],
 'wishes':[("Navyasree, these wishes are just for you.",0.95,0.55),("May your smile always stay as beautiful as it is today.",0.92,0.45),
  ("May happiness find its way into every part of your life.",0.92,0.45),("I wish you good health, peace of mind and lovely people around you.",0.92,0.3)],
 'future':[("And for the road ahead…",0.93,0.5),("I hope you achieve everything you've been working so hard for.",0.95,0.5),
  ("And never stop believing in yourself.",0.92,0.35),("Your future's full of possibilities.",0.94,0.3)],
 'closing':[("Once again, happy birthday, Navyasree!",1.03,0.5),("Stay happy, stay confident, and keep shining.",0.92,0.3)],
 'surprise':[("Well, Navyasree!",1.0,0.5),("Before we finish this beautiful celebration, I have one more special surprise for you.",0.97,0.45),
  ("Something created especially for you, filled with beautiful moments and cinematic memories.",0.97,0.5),("Are you ready?",0.98,0.8),
  ("Click the button below to watch your special cinematic surprise.",0.97,0.4),("Enjoy!",1.05,0.3)],
}
# how the names should sound (espeak guesses them wrong)
NAMES={"Navyasree":"nˈʌvjəʃɹˌiː","Navya":"nˈʌvjɑː","Hiremath":"hˈiːɹeɪmˌʌt"}
# The host's own voice: a blend of two Kokoro stock male voices (mostly the Hindi voice hm_omega reading English),
# then pitched slightly down and tone-shaped. HOST_VOICE=hm_psi (any stock voice name) skips the blend and the pitch change.
BLEND={'hm_omega':0.6,'am_fenrir':0.4}
STOCK=os.environ.get('HOST_VOICE')
VOICE=STOCK or sum(k.get_voice_style(n)*w for n,w in BLEND.items()).astype(np.float32)
PITCH=1.0 if STOCK else 0.91
PACE=0.93 # applied to every sentence speed below: a calmer, more deliberate delivery
TONE=f'rubberband=pitch={PITCH},highpass=f=60,bass=g=3:f=150,equalizer=f=3200:t=q:w=1:g=1.5,acompressor=threshold=0.12:ratio=2:attack=10:release=150'
ACCENT='en-gb'
def phonemes(s):
    ph=tk.phonemize(s,ACCENT)
    # swap espeak's guess for each name (longest first, including the possessive) for the intended sound
    for n,good in sorted(NAMES.items(),key=lambda x:-len(x[0])):
        for written,wanted in ((n+"'s",good+'z'),(n,good)):
            if not re.search(r'\b'+written+r"\b(?!')",s): continue
            guess=tk.phonemize(written,ACCENT).strip()
            found=next((g for g in (guess,guess.replace('ˈ','ˌ')) if g in ph),None)
            assert found,(written,guess,ph);ph=ph.replace(found,wanted)
    print(' ',s,'->',ph)
    return ph
LOUDNESS=-15.0 # target before limiting; results land near -17 LUFS, about 8 dB above the ducked music
WORK=TOOLS+'/work';os.makedirs(WORK,exist_ok=True);os.makedirs(OUT,exist_ok=True);total=0
ONLY=sys.argv[1:] # name clips to rebuild just those
for key,sents in L.items():
    if ONLY and key not in ONLY: continue
    parts=[];meta=[];t=0.05;parts.append(np.zeros(int(.05*24000),np.float32))
    for s,speed,gap in sents:
        ph=phonemes(s)
        a,sr=k.create(ph,voice=VOICE,speed=speed*PACE,lang=ACCENT,is_phonemes=True)
        parts.append(a.astype(np.float32));d=len(a)/sr;meta.append({'text':s,'start':round(t,3),'end':round(t+d,3)});t+=d
        parts.append(np.zeros(int(gap*sr),np.float32));t+=gap
    a=np.concatenate(parts);a*=0.9/np.abs(a).max()
    sf.write(f'{WORK}/{key}.raw.wav',a,24000,subtype='PCM_16')
    # same length in and out, so the sentence timings stay true; the mouth cues are read from the finished sound
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{WORK}/{key}.raw.wav','-af',TONE+',apad','-t',f'{len(a)/24000:.6f}','-ar','24000','-ac','1','-c:a','pcm_s16le',f'{WORK}/{key}.wav'],check=True)
    a=sf.read(f'{WORK}/{key}.wav',dtype='float32')[0]
    open(f'{WORK}/{key}.txt','w').write(' '.join(x[0] for x in sents))
    subprocess.run([RHUBARB,'-q','-f','json','--extendedShapes','GHX','-d',f'{WORK}/{key}.txt','-o',f'{WORK}/{key}.cues.json',f'{WORK}/{key}.wav'],check=True)
    c=json.load(open(f'{WORK}/{key}.cues.json'))['mouthCues']
    meter=subprocess.run(['ffmpeg','-hide_banner','-i',f'{WORK}/{key}.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    gain=LOUDNESS-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',meter)[-1])
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{WORK}/{key}.wav','-af',f'volume={gain:.2f}dB,alimiter=limit=0.70:level=false:attack=2:release=60','-b:a','64k',f'{WORK}/{key}.mp3'],check=True)
    b=open(f'{WORK}/{key}.mp3','rb').read();total+=len(b)
    json.dump({'duration':round(len(a)/24000,3),'sentences':meta,'cues':gate([[x['start'],x['value']] for x in c],a,24000,len(a)/24000),'audio':'data:audio/mpeg;base64,'+base64.b64encode(b).decode()},open(f'{OUT}/{key}.json','w'),separators=(',',':'))
    print(key,round(len(a)/24000,1),len(c))
print(total)

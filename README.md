# Navyasree Hiremath — Birthday Celebration

A cinematic single-page birthday website: Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion ·
Three.js / React Three Fiber / Drei · Lucide icons. The only external service is Resend, for emailing visitor feedback.

## 1. Update your existing folder (keeps your photos and videos)

Your photos and videos are **not** inside this package. If the previous version already runs on your PC:

1. Back up the whole project folder.
2. Delete the old `src` folder (some files were renamed, so copying over it would leave stale ones).
3. Copy everything from this package into the project folder, **replacing** files (including
   `public\models\navyasree-doll-web.glb`; an older copy stops the host's gestures). Do **not** delete `public`.
   Your `public\images` and `public\video` stay as they are; `public\music` and the new host model are added.
4. If you had edited photo captions, copy them from your backup into `src\data\manifest.json`
   (the new file also contains the music path and the Growing Years groups).

Keep the exact file names, including `Navya cinematic 4k .mp4` (space before `.mp4`) and `Navya dslr.JPG`.

## 2. Run locally

Install Node.js 20 or newer (nodejs.org), open a terminal in the project folder, then:

    npm install
    npm run check-assets      # lists any missing or differently-spelled file
    npm run dev               # open http://localhost:3000

Production test:

    npm run build
    npm start

### Local test checklist (with your real media)
- Every photo appears, nothing shows "Photo not found", and captions suit the picture (edit `src/data/manifest.json`).
- Review the `reference` photos; remove any line in the manifest you would rather not show to family.
- Background video moves faintly behind all scenes and makes no sound.
- *The Rose* starts by itself if the browser allows it, otherwise at "Tap to Begin". The host speaks about 7 seconds after he appears; listen to how "Navya", "Navyasree" and "Hiremath" are pronounced.
- Growing Years: the three groups are guessed from file names. Reorder them in `src/data/manifest.json` (`growingGroups`).
- At the end: introduction → gold button → curtains → your video with sound → ending, with both replay buttons and the
  wishes form already open below them.
- Wishes for Tomorrow: the wishes turn with the host's reading; choosing one by hand keeps it on screen until he finishes.
- Behind the video, a blurred copy of the picture with gold light and petals fills the space around it. Judge it with your real 4K file.
- When the video ends everything stays silent. "Replay entire celebration" starts *The Rose* again from the beginning.
- Test on a real Android phone and iPhone after deploying.

## Email for visitor feedback (prajwalnj1912@gmail.com)

Messages are sent by the server route `src/app/api/feedback/route.ts` through [Resend](https://resend.com).
**Delivery has not been tested with a real account. Treat it as unproven until your own test email arrives.**

The form asks for a name (optional) and birthday wishes (required). The email's subject is
"A Birthday Wish for Navyasree" and it contains the name (or "Anonymous Visitor"), the date and time, and the
whole message.

1. Sign up at resend.com **using prajwalnj1912@gmail.com**. Without your own domain, Resend's test sender
   (`onboarding@resend.dev`) only delivers to the address of the Resend account itself.
2. In Resend: **API Keys → Create API Key** (permission "Sending access") and copy it.
3. Open `.env.local` in the project folder (create it from `.env.example` if missing) and set:

       RESEND_API_KEY=your_resend_api_key
       FEEDBACK_TO_EMAIL=prajwalnj1912@gmail.com
       FEEDBACK_FROM_EMAIL=onboarding@resend.dev

   Replace `your_resend_api_key` with your real key. Then run `npm run test-email`; it says whether Resend
   accepted a test message, without printing the key.

4. Restart `npm run dev`. Go to the end of the site, watch the video, send a test message, and check the inbox
   **and the spam folder**. Resend's **Emails** page shows the delivery status.
5. On Vercel: **Project → Settings → Environment Variables**, add `RESEND_API_KEY` and `FEEDBACK_TO_EMAIL`
   and `FEEDBACK_FROM_EMAIL`, then **Redeploy**.

Never put the key in any other file, and never commit `.env.local` (Git already ignores it).
To send from your own address, verify a domain in Resend and set `FEEDBACK_FROM_EMAIL`.

Protection: input limits and clean-up, plain-text email, same-site check, hidden honeypot field, minimum fill-in time,
duplicate suppression and a limit of 4 messages per visitor per 10 minutes. The limits are held in memory, so on Vercel
they are best-effort per server instance. The website stores and logs no message text; Resend keeps its own sending records.

## Sound

| Sound | Source | Level |
|---|---|---|
| Background music | `public/music/The Rose (Instrumental).mp3` (your file, unmodified) | 30%, dipping to about 18% while the host speaks; it never stops for him |
| Host voice | `src/data/voice/*.json` | 80%, mastered to about -17 LUFS; separate slider |
| Background video | `Navya B and W.mp4` | permanently muted |
| Cinematic video | its own soundtrack | starts at 90%; music fades out and pauses, and stays paused on the ending screen |

Everything music-related lives in `src/lib/audioManager.ts`. The music starts with the visitor's first tap or key press.
The loop turns round at 131.4 s to skip the silence at the end of the recording (`LOOP_END`; change it if you swap the file).
If the repository is public, consider whether you have the right to publish the music track.

## 3. Check video size before GitHub

GitHub warns above 50 MiB, blocks files above 100 MiB, and the browser upload page allows only 25 MiB per file.
A 4K video can easily exceed this. Options:
- **Git LFS:** `git lfs install`, `git lfs track "*.mp4"`, commit `.gitattributes` before adding the videos.
  Then in Vercel: Project → Settings → Git → enable **Git Large File Storage**, and redeploy.
- **Or** export a smaller 1080p H.264 version yourself and use it under the same file name (keep your 4K master safe).
  A large 4K file will also be slow on phone data. Videos should be H.264 + AAC MP4 with "fast start".

## 4. Upload to GitHub

Create an empty repository on github.com (private is recommended — these are family photos), then:

    git init
    git add .
    git commit -m "Birthday website for Navyasree"
    git branch -M main
    git remote add origin https://github.com/<your-username>/<repo-name>.git
    git push -u origin main

## 5. Deploy on Vercel

1. vercel.com → **Add New → Project** → import the repository.
2. Framework preset: **Next.js** (detected). Add the environment variables from the email section above.
3. **Deploy**, then share the `https://….vercel.app` address.

Anyone with the link can see the photos (search engines are asked not to index the page).

## 6. Update later

    git add .
    git commit -m "Update"
    git push

Vercel redeploys automatically.

## Editing content
| What | Where |
|---|---|
| Photo list and captions, video paths | `src/data/manifest.json` |
| Wishes | `src/data/wishes.ts` |
| Scene colours, effects, host position | `src/data/scenes.ts` |
| Spoken lines | `scripts/host-script.json` and `public/audio/host/` (see Voice) |

## The 3D host: what is real and what is not

Inspection of `public/models/navyasree-doll.glb`: a single static mesh (about 1.5 million triangles), **no skeleton,
no bones, no morph targets, no jaw control, no animation clips**, with both hands modelled inside the pockets.

Your original file is untouched. The site loads `navyasree-doll-web.glb`, a derived copy made by
`scripts/rig-host.mjs`: simplified to about 120k triangles (3.4 MB) with a custom rig
(spine, head, shoulder, leg and right-arm bones; morphs `jawOpen, mouthWide, mouthRound, mouthSmile, browUp`).
Mouth interior and eyelids are painted by a shader (`src/lib/faceShader.ts`).
Because the right hand was inside the pocket, the script moves the bare right arm into its own mesh (shown at rest)
and swaps in a modelled arm and hand while he gestures. At rest he looks like the original.

| Feature | Status |
|---|---|
| Breathing, weight shift, head and shoulder movement, body turn, bow, celebratory bounce | Works (procedural) |
| Walk-on with leg steps, swinging right arm, bob and weight sway | Works (short entrance; the left hand stays in the pocket) |
| Right hand: wave, open welcome, explaining, presenting, pointing down, celebrating, farewell wave | Works. Hand and gesturing arm are newly modelled with a flat skin colour, so they are smoother than the original texture; small notches can show at the sleeve hem up close |
| Left-hand gestures, clapping, individual finger animation, the original wrist watch on the gesturing arm | **Not available** (the watch is on the left wrist and is unchanged) |
| Follows the visitor's pointer with his head | Works (desktop) |
| Blink, smile, eyebrows | Approximate; painted eyelids |
| Lip sync | Mouth shapes timed by Rhubarb Lip Sync from the actual recordings. Stylised, not film-grade; no TH shape, no tongue |
| Eye (iris) movement | **Not available**: eyes are painted on the texture |

For film-grade animation you would need a re-made character in an A-pose with separate fingers and facial shape keys
(for example rigged with mixamo.com and Blender). Replacing the model also means retuning `controller.ts`,
`gestures.ts`, the camera framing in `HostModel.tsx` and the face coordinates in `faceShader.ts`.

## Voice
The host's lines are recorded MP3 files in `public/audio/host/`, made with ElevenLabs (voice "Indian Film Narrator",
Eleven v4, stability 50%, similarity 75%). The site plays those files as they are; no API key is used by the website.
Subtitle timings and mouth cues are kept in `src/data/voice/<clip>.json`.

To change a line: edit `scripts/host-script.json`, make a new MP3 with the same voice, save it as
`public/audio/host/<clip>.mp3`, then run `python scripts/import-voice.py <clip>` (see the notes at the top of that file).
Check `src/components/host/gestures.ts` has one gesture per line, and keep `src/data/wishes.ts` matching the wishes.

ElevenLabs' free plan is for non-commercial use and requires crediting ElevenLabs.

## Regenerating (optional)
- Voice: see the Voice section above.
- Rig: `npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions draco3dgltf meshoptimizer sharp`
  then `node scripts/rig-host.mjs`.

## Project structure
    public/{images/…, video/, models/, music/}
    src/app/                 layout and page
    src/components/layout/   Experience, Navigation, SceneShell
    src/components/scenes/   Welcome, BirthdayHero, Childhood, GrowingYears, Portraits, Celebrations, Travel, Wishes, Finale, CinematicSurprise
    src/components/gallery/  PhotoFrame, Lightbox, GalleryContext
    src/components/host/     HostStage, HostCanvas, HostModel, SpeechBar, controller, gestures
    src/components/feedback/ FeedbackForm, useFeedback
    src/app/api/feedback/    email route
    src/components/effects/  BackgroundVideo, Atmosphere (one canvas), Decorations
    src/data/ hooks/ lib/ styles/
    scripts/                 check-assets, rig-host, hand-geometry, make-voice

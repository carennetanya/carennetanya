# Locker portfolio

An interactive 3D portfolio built with Next.js, React Three Fiber and three.js.

After the WELCOME screen and a teal mosaic dissolve, the camera starts high above a small bank of
a closed wardrobe, swings round to face them while descending and dollying in, and the second door
opens on the way. Click the ID card, turntable, folders or typewriter to fly in and open
About, Skills, Selected work and Contact.

The walnut wardrobe stands in a 3D cutaway bedroom: wallpapered wall with a window, wooden floor, bed, nightstand lamp,
desk, beanbag, rug, plants and fairy lights (`components/Bedroom.tsx`).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Make it yours

- `lib/me.ts`: name, role, city, bio, email, Instagram. All content is sample text.
- `components/Panels.tsx`: skills, posters, gallery tiles, films, writing entries.
- `lib/draw.ts`: the painted textures (wood doors, brass knobs, mirror, ID card, folders, wallpaper, floor, rug, posters). Wood and brass colours are exported at the top of the wardrobe section.
- `components/Wardrobe.tsx`: the wardrobe geometry and the four clickable objects.
- `components/Bedroom.tsx`: room colours and furniture positions.

## Tune the camera move

`components/CameraRig.tsx` holds the start pose (`START`), end pose and easing.
`lib/types.ts` holds `INTRO_SECONDS` and when the door opens (`DOOR_DELAY`, `DOOR_DURATION`).
Users who prefer reduced motion skip the move.

## Deploy

Import the repo in Vercel. It is detected as a Next.js project, so no settings are needed.
Every push to `main` then deploys automatically.


## Opening sequence

The page opens in pitch black. A glowing light enters from the left, drags a trail of particles to the centre
and condenses into the word "Caren". The camera then glides through the text toward the bedroom window, an
"Open here" button waits in front of it, and clicking it swings the window open, floods the room with light and
descends onto the wardrobe.

- `components/Prologue.tsx` - GPU particle trail, text morph, camera dolly, button and window-opening timeline
- `lib/types.ts` - `Env`, the shared lighting state that brings the lamps, fairy lights and daylight up from black
- Links such as `/#about` and reduced-motion users skip straight to the lit room.

## Real time and Christmas modes

Two buttons sit top left once the room appears.

- **Real time** matches the room to the visitor's clock. By day the sky turns blue, the city brightens, the lamps
  and fairy lights switch off and sunlight fills the room; after about 19:30 it is night again with the lamps on.
  Off (the default) keeps the room at night. See `daylightAt()` in `lib/types.ts` and `Env.sun`.
- **Christmas** adds a tree, presents, a garland, a wreath, red/green/gold fairy lights and snow, and starts
  "The Christmas Song" (Camila Cabello and Shawn Mendes) in a small embedded YouTube player (`components/Modes.tsx`,
  video id in `SONG_ID`). The click that switches the mode on is what lets the browser autoplay the sound.

# Scroll film: a new route where nothing spawns

Date: 2026-12-10. Status: draft for approval. Section of the site: "The reality" (`app/src/components/vn/ScrollCraft.tsx`).

## Intent

The scroll film is one continuous camera move past people absorbed in their phones. It ends on a blank
phone screen, where the VN logo lands. The current film (and the Dec 10 test) looks fake because the
camera reaches places that could not be there. In the test, the camera walked into a street-corner café
and found a train track behind it, where a street had just been visible. The owner wants a film where
every place the camera reaches looks like it was always there, with more people on phones in the café,
and is happy to change the places themselves to get that. The owner picked "same story, new route" and
left the route to me.

## Goals

- One believable walk: each next place sits physically next to the last one and is visible, or clearly
  implied, before the camera gets there.
- The story stays: ordinary people at every stop, all looking at their phones, ending on the phone screen.
- The café has several people on phones (owner's request), revealed by the camera rather than appearing.
- Sharp, clean, uncluttered pictures (memory "Start picture rules": no extra objects, no text, no
  people behind glass in the start picture).

## Non-goals

- No change to the website code. The new wide film replaces `app/public/film/leg-0..6.mp4` (+ `.webp`
  posters) only after the owner approves the finished film; the live film stays until then. The tall
  phone files are added later the same way.
- No new storytelling ideas beyond the route below.

## Anti-goals (a failure even if it "works")

- A place appears that was not there a moment earlier (the train-track problem).
- People pop into existence in open view. (Walking in from a side street or around a corner is fine;
  that is how people arrive in real life.)
- In the start picture: anyone other than the four commuters, including small figures behind glass.
- The camera passes through closed glass or a window.
- Dissolves, cuts or blending between two places (Gemini did this; it is disqualified).
- Daylight changing inside the take.
- Text, signs, logos, timetables, route numbers anywhere, including on the bus.
- Faces warping. Keep people at a calm distance; no face filling the frame.

## Constraints

- Site: 7 pieces ("legs") of about 8 s each, 16:9, scrubbed by scroll. The last piece ends on a clean,
  blank off-white phone screen filling the frame. Captions start at legs 1.12, 2.12, 3.12, 5.08 and 6.3
  and are placed to avoid each scene's subject; their positions get re-checked once the new film is in.
- Method: the scroll-world skill as written. One continuous forward take; leg 0 starts from the start
  picture; every later leg starts from the previous leg's actual last frame; no end pictures; every leg
  ends with about 1 s of slow forward drift; one model for the whole chain.
- Model: Seedance 2.0 on Higgsfield credits (Monid's CLI is not installed). It passed the Dec 10 test:
  clean, continuous, invisible join. Gemini 1.2 and Seedance 2.5 are out (dissolves / cannot hold the
  start picture).
- Every credit spend needs the owner's yes for that exact run.

## Approaches

1. **Same seven places, fix how they connect.** Keeps the live film's places. Some joins stay forced: a
   train cannot open onto a pedestrian crossing, and the canteen-to-home jump goes through a window and
   from lunch to dusk.
2. **Same story, new route (picked by the owner).** Places that really sit next to each other, one
   evening, so every next place can be shown before the camera reaches it.
3. **Separate shots with cuts.** Removes the geography problem, but the site's whole idea is one
   continuous flight. Dropped.

## The map

Everything happens on one street corner and the building across from it. Seen from above, with the
camera starting at the bottom and walking up:

```
            +----------------------+
            |  apartment building  |   front door propped open,
            |  (warm windows)      |   warm stairwell inside
            +----------[door]------+
   ---------------------------------------------- side street
            ||||| zebra crossing |||||
   ----+  +---------------------------------------
       |  |  corner building: CAFÉ   [open door] |
 street|  |  frosted lower windows               |
 (bus  |  +--------------------------------------+
 stops |     pavement
 here) |  [ bus shelter + 4 commuters ]
       |     pavement
       |        ^ camera starts here, walking up
```

- Traffic drives on the right, so the bus stops at the kerb on the camera's left, doors facing the
  pavement, and travels in the camera's walking direction. Its rear door ends up by the café's door and
  its front door by the corner.
- The bus is not in the start picture. It pulls in during leg 1, seen through the café window: a vehicle
  arriving along a road the viewer has already seen, not a place appearing.
- The zebra crossing is across the side street at the corner, so in the start picture it is hidden
  behind the café's corner building. Pedestrians gather there while the camera is inside, coming from the
  side street.

## The route

One evening at blue hour, then night indoors.

| Leg | Place | Already visible before the camera gets there | People | Camera | Ends looking at |
|---|---|---|---|---|---|
| 0 | The pavement at blue hour (the start picture) | Everything: shelter, café corner, empty street | The 4 commuters at the shelter | Glides past the shelter at a calm distance, along the pavement | The café's open door |
| 1 | The café | Seen in the start picture. Its lower windows are frosted, so nobody inside showed. | 4-5 people at tables on phones: a couple opposite each other, two friends side by side, one person alone | Enters, glides between tables. Through the window, a city bus pulls in at the stop outside and opens its doors. | The café's open door, with the bus standing at the kerb right outside, its rear door open |
| 2 | The bus (standing at the stop, engine idling) | Seen arriving in leg 1 | 6-8 passengers seated and standing, on phones | Steps across the pavement, boards through the rear door, glides forward down the aisle | The open front door, with the zebra crossing just ahead where pedestrians wait or start to cross |
| 3 | The crossing | Seen through the bus's front door and windscreen | 8-10 people crossing in both directions, heads down on phones, at mid distance | Steps off, crosses the side street with them | The apartment building's propped-open front door, warm stairwell inside |
| 4 | Apartment stairwell | Seen through the open front door in leg 3 | One young man sitting on the stairs, scrolling | Enters, rises up one flight like someone walking up | A flat's front door standing open on the landing, a hallway and the TV glow of a living room beyond |
| 5 | Living room | Seen down the hallway at the end of leg 4 | A family of four side by side on the sofa, each on their own phone, TV on and ignored, a floor lamp | Glides past the sofa at a calm distance | A half-open bedroom door at the back of the room, dark inside, faint cool phone glow |
| 6 | Bedroom | The door and the glow were seen in leg 5 | A young woman in a knitted sweater under a duvet, holding her phone above her face | Over her shoulder, pushes in to the phone | The blank off-white screen filling the whole frame (logo lands here) |

### The rules that stop places spawning

- **Show it before you go there.** Every place the camera enters is visible, or clearly implied, at the
  start of the leg that enters it. The leg prompt names what was seen ("the bus standing outside the
  café's open door"), so the model continues it instead of inventing it.
- **People arrive like people.** In the film, people may first be seen through a vehicle's windows or
  walk in from a side street; they never pop up in open view. The start picture has only the four
  commuters.
- **Open doors only.** Every threshold is an open door the camera has already seen. No windows, no
  closed glass.
- **One evening.** Blue hour outside; lamps inside; night only behind curtains. No daylight.
- **Calm distance.** No face fills the frame. Groups stay small: café 4-5, bus 6-8, crossing 8-10.
- **Nothing extra.** No signs or text, no parked cars, wires, bins or street clutter. A plain bus with no
  route number, no destination display text and no adverts.

## The start picture

A new picture, made with Nano Banana 3 (the owner preferred its look in the Dec 10 round), 16:9, 4K,
in the style of `art-source/scroll-world/prompts/v3/still_0_v3c.txt`, with its exclusion list kept:

- A wet city pavement at blue hour, camera at chest height looking along it.
- On the right, the same kind of glass bus shelter and the same four commuters as picture B (grey-haired
  woman in a rust scarf standing; man in navy coat and woman with ponytail and earbuds on the bench;
  young man in a beanie leaning on the far post), at mid distance.
- Beyond the shelter on the right, the corner building's ground-floor café, its door propped open, lower
  windows frosted glass, upper part clear, showing warm pendant lamps. No people visible inside.
- On the left, the empty wet street (no bus, no cars). Ahead in the distance, the street continues past
  the corner to calm buildings with warm windows.
- No text or signs anywhere. Stations and bus stops normally carry them, so the prompt says so explicitly.

Four candidates, checked at 100% zoom for hidden people and text. The owner picks one.

## The phone version (owner chose: wide film first, then a tall phone film)

Today phones get an empty box: the site already asks for tall phone files
(`app/public/film/leg-i-m.mp4` + `leg-i-m.webp`, played full-bleed below 768 px wide, see
`app/src/styles.css` "Phones get the native 9:16 chain"), but none exist. The phone film is a second,
separate chain of the same route, made natively in 9:16, not a crop of the wide film.

Checked before committing (free checks, 2026-12-10):

- Seedance 2.0 accepts 9:16, and Nano Banana 3 makes 9:16 pictures. A tall 8 s 1080p piece is quoted at
  96 credits, the same as a wide one.
- No code change is needed: only the 7 tall clips and 7 posters are added (720 wide, `-g 4`, crf 23,
  per the skill's phone encode).
- How the route fits a tall frame:
  - Good fits: the bus aisle, the stairwell, and the bedroom push-in (the phone screen is itself tall).
  - Workable: the café and the crossing show fewer people side by side at once.
  - Weak spots, handled in the tall prompts:
    - The start picture must fit the shelter, the commuters and the café door into a narrow frame. Looking
      straight down the pavement stacks them in depth, which suits a tall frame.
    - In the living room, four people side by side is a wide subject. The tall version sees the sofa
      from an angle, so the family recedes into the frame.
- Not yet proven: whether a tall start picture holds the shelter, the four commuters and the café door
  clearly. That is tested cheaply in step 1 below, before any tall video is made.

The tall chain only starts after the owner has approved the finished wide film, and it gets its own yes.

## How it gets made, and where it stops

1. Start pictures: 4 wide candidates plus 2 tall test candidates (about 12 credits). Stop, owner picks the
   wide one and sees whether the tall layout works.
2. Wide legs 0-1 (the pavement and the café, bus arriving): about 192 credits at 1080p. Stop, show them
   joined.
3. Wide legs 2-3 (bus and crossing): about 192 credits. Stop and show.
4. Wide legs 4-6 (stairwell, living room, bedroom): about 288 credits. Stop and show the whole film.
5. Then: encode for the site, swap the files, re-check caption positions, and update one line of section
   text.
6. Tall phone film: a tall start picture (about 8 credits for 4 candidates), then the same three stops as
   steps 2-4 (about 672 credits), then add the phone files and check on a phone-sized screen.

Each step gets its own yes; failed legs are not re-made without asking. About 680 credits for the wide
film and about 680 for the tall one, each plus about 15% for re-tries (about 1,570 in all, against a
balance of about 5,900).

## Calls I made (the owner can overrule)

- **A bus instead of a train.** A train needs a station, and a train standing at a platform is a dead end:
  the camera can only get off where it got on. A bus waiting at the kerb outside the café can be boarded
  at the back and left at the front, right at the corner, so the whole first half stays on one street
  corner. Trams were ruled out because they need overhead wires (thin lines that warp).
- **Evening instead of a full day.** It removes the light jumping inside one take.
- **The office canteen is dropped.** The section text says "At the café, on the train, at the desk, late
  at night"; it would become something like "At the café, on the bus, on the way home, late at night",
  in both Danish and English.
- **No cheap low-resolution draft of the whole route first.** A draft's frames cannot be reused (a 1080p
  re-render would come out differently), and the stops after every two legs already catch a route
  problem before much is spent.
- **1080p, not 4K.** The live film is 864x496, so 1080p is already over twice as sharp, and 4K would make
  the film about 4x heavier to load while scrolling.

## Left to the builder

Exact prompt wording; the order of descriptions inside each prompt; small composition details that do not
break the rules above; frame checks (first frame matches, faces and hands at full size, no dissolves,
last frame is a slow forward drift toward the next place).

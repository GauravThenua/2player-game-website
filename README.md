# DuoPlay — Online 2-Player Game Website

Pick any of **14 real-time online 2-player games**, copy one **invite link**, send it to your friend, and play live together from anywhere — zero sign-up required!

## Games Included (20)

**Sports & Shooting (60 FPS Interpolated Real-Time)**
- Pro Football (mowed stadium pitch, momentum physics, power kicks, sprint stamina, Golden Goal overtime)
- Arena Duel Shooter (tactical 1v1 courtyard gunfight with crates, bunkers, sandbags, dodge dash, medkits & rapid fire)
- Tour de Duo Cycling (scenic Alpine mountain road race with elevation slopes, drafting slipstream & sprint stamina)

**Racing & Action (60 FPS Interpolated Real-Time)**
- Grand Prix Racing (long winding Silverline circuit, gravel traps, red/white curbs, trees, DRS zones, skid marks, minimap & Turbo Boost)
- Highway Moto Race (realistic golden-hour 2.5D highway, superbike with leaning rider, throttle/brake/steering, traffic cars/SUVs/trucks, slipstream drafting & 340+ KM/H Nitro Boost)
- Air Hockey (authentic brushed ice arcade table & physics)
- Table Pong (classic green court with spin & paddle power-ups)
- Light Cycles / Tron (trail arena duel)

**Word Puzzles**
- Guess the Word (both players hide a secret 3–12 letter word, then guess letters A–Z one at a time to reveal exact positions!)
- Word Duel (head-to-head 5-letter Wordle race with live opponent color progress)
- Word Scramble (real-time wooden tile anagram speed race with clues & hints)

**Board & Strategy**
- Ludo Classic (vibrant authentic board, 3D dice, safe star tiles, captures, bonus rolls)
- Chess (tournament walnut wood board, full rules via `chess.js`)
- Checkers (warm wood board, forced captures, multi-jumps, kings)
- Connect Four (classic royal-blue rack with glossy discs)
- Tic Tac Toe (warm wood/cream board)
- Battleship (deep ocean grid, fleet randomization, fog-of-war battle)

**Quick Duels**
- Rock Paper Scissors (simultaneous secret picks & reveal)
- Memory Match (24-card pair duel)
- Reaction Duel (red-to-green reflex test)

## Run Locally

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser. Click any game to create a room and either click **Test in New Tab** or paste the invite link into another tab/device to play immediately!

## Play Online With Friends Anywhere

To let friends outside your computer open your invite link:

1. **Quick share (no deployment):** Run a tunnel while the server is running:
   ```bash
   npx cloudflared tunnel --url http://localhost:3000
   ```
   Open the generated `https://*.trycloudflare.com` URL and share the invite link from there.
2. **Permanent free hosting (Render / Railway / Fly.io):**
   - Push this repo to GitHub.
   - Create a new Web Service with **Build Command:** `npm install` and **Start Command:** `npm start`.
   - The server already binds to `0.0.0.0` and reads `process.env.PORT`.

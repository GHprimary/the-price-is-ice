# The Price Is Ice ❄️ — with Robert Cane the Third

A Christmas price-guessing party game. The host opens `/host` on a TV (or AirPlays from a phone); players scan the QR code (or open `/join?code=XXXX`) on their phones, pick a name and build a character.

## Rounds
1. **Toys for Tots** – 5 small items. Everyone guesses at once (20 s).
2. **Price Tag Plunder** – 5 big items (20 s each).
3. **The Frozen Cart** – pick exactly 3 of 6 items to get closest to **$500** (30 s).

Scoring: rounds 1–2 `round(1000 × max(0, 1 − |guess − price| / price))`, exact +500. Frozen Cart `round(3000 × max(0, 1 − |total − 500| / 500))`, exact $500 +1000. No answer = 0.

Prices are real retailer prices (source URL + date checked in `items.json`); photos are served from `public/items`. Rules text lives in `public/rules.js`.

## Run
```
npm install
node server.js   # PORT env, default 3000
node sim.js      # bot simulation (3/8/16 players)
```

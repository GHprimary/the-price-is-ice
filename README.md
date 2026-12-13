# The Price Is Ice ❄️ — with Robert Cane III

A Christmas price-guessing party game. The host opens `/host` on a TV (or AirPlays from a phone); players scan the QR code (or open `/join?code=XXXX`) on their phones, pick a name and build a character.

## Rounds
1. **Toys for Tots** – 5 small items. Everyone guesses at once (20 s).
2. **Price Tag Plunder** – 5 big items (20 s each).
3. **The Frozen Cart** – pick exactly 3 of 9 items (3x3 grid) to get closest to **$500** (30 s).

Scoring: rounds 1–2 `round(1000 × max(0, 1 − |guess − price| / price))`, exact +500. Frozen Cart `round(3000 × max(0, 1 − |total − 500| / 500))`, exact $500 +1000. No answer = 0.

Prices are real retailer prices (source URL + date checked in `items.json`); photos are served from `public/items`. Rules text lives in `public/rules.js`.

## Run
```
npm install
node server.js   # PORT env, default 3000
node sim.js      # bot simulation (3/8/16 players)
```

## Editions
Pick **Classic** or **Christmas Movie Edition** in the lobby before Begin. Movie items live in `items-movie.json` (same fields as `items.json` plus `movie`: the film shown as "From: ..."; `pool` is small/big/cart, price + source URL + date checked). If the movie file has fewer items than a game needs (5 small, 5 big, 9 cart), the rest are filled from Classic.

## Reveal
After the real price shows, points pop onto the lecterns one at a time from lowest to highest (rising pitch); the best guess gets a banner and fanfare. Same for the Frozen Cart totals.

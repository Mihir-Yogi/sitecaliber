# SITECALIBER

A MERN landing site (MongoDB · Express · React · Node). In the hero, a human hand and a
neon technology hand reach toward each other, drawn live as a dot matrix on a `<canvas>`.

- On load the dots assemble while the hands glide in, then stop just before the fingertips touch.
- Hovering (or focusing) “Start your project” makes the fingertips touch, with a spark of dots;
  moving away eases them back.

## Hand source

The dots are sampled from `reference/hands-reference.jpg`. After changing that image, cut the
hands out again:

```powershell
python scripts/prepare_dot_source.py
```

This removes the background, the text labels and the spark from the reference and writes
`client/src/dotHands/human.png`, `tech.png` (neon lines only) and `source.json` (fingertip positions).
It needs Python with `numpy`, `pillow` and `opencv-python`.

## Run it

```powershell
npm install
npm run dev
```

- Web: http://localhost:5173 (Vite + React, proxies `/api` to the server)
- API: http://localhost:5000 (Express)

MongoDB is optional. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`
to store “Start your project” enquiries in MongoDB. Without it they are kept in memory.

## Production

```powershell
npm run build
npm start
```

Express then serves the built React app and the API from one port (5000).

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | `{ ok, db: "mongodb" \| "memory" }` |
| GET | `/api/content` | Hero copy and nav links (`server/src/content.js`) |
| POST | `/api/leads` | `{ name, email, message }` saves a project enquiry |

## Layout

```
client/
  src/dotHands/engine.js     dot-matrix renderer: intro, breathing, hover touch, spark
  src/dotHands/*.png, .json  hand cut-outs + fingertip positions (generated)
  src/components/            Nav, DotHands, ProjectModal
reference/                   reference image the hands are cut from
scripts/prepare_dot_source.py  cuts the hands out of the reference
server/
  src/index.js               Express app, serves client/dist in production
  src/routes/api.js          content + leads endpoints
  src/models/Lead.js         Mongoose model
```

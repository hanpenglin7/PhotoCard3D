# Photo Card 3D

Photo Card 3D turns one or two photos into a self-contained, flippable 3D card you can open in any modern browser.

Upload a front image for a single-sided card and the back is filled with white automatically. Upload both sides for a double-sided card. The generator runs entirely in your browser, builds an offline HTML file with the images embedded, and never uploads your photos to a server.

## Features

- Single-sided or double-sided cards
- Drag to rotate, scroll or pinch to zoom, double-click / double-tap to flip
- Snap-to-face buttons that land the card flat against the screen
- Optional first-open confetti
- Optional 90° clockwise rotation for portrait cards photographed in landscape
- Download as `.html` or `.htm` (same format)

## Quick start

Serve the project over HTTP (ES modules do not run from `file://`):

```bash
python -m http.server 8080
```

Open `http://localhost:8080`, choose Single or Double, upload your photo(s), hit **Preview**, then download the card.

You can also host the same folder on GitHub Pages or any static host so others can use the generator online.

## Generated cards

The downloaded file is standalone. Friends can open it directly in Chrome, Safari, or another system browser. If a chat app's in-app preview fails, download the file first and open it with a full browser.

## Project layout

```
index.html      generator UI
src/app.js      upload, preview, download
src/viewer.js   3D card HTML template
src/styles.css  generator styles
```

## License

MIT

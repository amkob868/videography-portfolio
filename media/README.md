# media/

Your local media library. This folder mirrors the private **media S3 bucket** and is served at
`/media/<path>`:

| Environment | `/media/concert.mp4` resolves to                          |
| ----------- | --------------------------------------------------------- |
| `npm run dev` | `./media/concert.mp4` (served by a Vite middleware)      |
| Production    | `s3://<media-bucket>/concert.mp4` via CloudFront `/media/*` |

Video and image files here are **gitignored** (see `.gitignore`); only `placeholders/*.svg` is
committed. Upload with `npm run upload:media` — it only ever adds/updates files.

Expected files referenced by the default data (drop them in when ready):

```
media/
  hero-poster.jpg        full-width photograph in the About section (site.media.banner)
  demo-reel.mp4          the Reel section
  <project-slug>.mp4     one per project (see src/data/projects.ts)
  <project-slug>.jpg     16:9 poster per project (1600×900 or larger)
  portrait.jpg           4:5 portrait for About (then update src/data/site.ts)
  loops/<slug>.mp4       short muted grid loops (npm run loop -- media/<slug>.mp4 --start 10 --duration 6)
  captions/*.vtt         optional WebVTT captions
  placeholders/          committed SVG posters used until the above exist
  originals/             full-resolution masters (never uploaded; export web sizes from here)
```

Web export guidance: hero/poster JPGs at 2560px wide, quality ~80 (a few hundred KB to ~1 MB).
Example with macOS `sips`: `sips -s format jpeg --resampleWidth 2560 -s formatOptions 80 originals/x.jpg --out x.jpg`

Tip for hover-preview loops: export H.264, 1080p, no audio, ~4–8 Mbps, `-movflags +faststart`.

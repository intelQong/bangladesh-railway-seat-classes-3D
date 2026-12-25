# Bangladesh train seat classes

A free, unofficial website that shows what each Bangladesh Railway ticket class looks like inside, what its name means and what it costs. English and Bangla. It does not sell tickets and is not run by Bangladesh Railway.

## Status (December 25, 2026)
First draft. The website is not switched on yet.

Done:
- Plain-language text for nine classes: S_CHAIR, SNIGDHA, AC_S, AC_B, F_BERTH, F_SEAT, F_CHAIR, SHOVAN, SHULOV
- 3D view for S_CHAIR and SNIGDHA, with a still drawing where 3D can't run
- Reported fares for six routes, with date and source
- A photo slot for each class that needs recorded permission
- Page title, description, sitemap and robots file

Checked: the page logic in both languages, the photo rule, and a rough layout at phone and desktop width. The 3D models were drawn as still pictures.
Not checked: the live 3D in a real browser or on an iPhone, dark mode, and the Bangla by a second reader.

## Files
| File | What it holds |
|---|---|
| `index.html` | All text, English and Bangla side by side |
| `style.css` | Look and phone layout |
| `app.js` | Language, fares, photos and moving around in 3D |
| `coach.js` | The 3D coaches. Sizes are estimates, listed at the top in `SPEC` |
| `data/fares.json` | Fares |
| `data/photos.json` | Photo list and permissions |
| `vendor/` | Three.js 0.170.0 (MIT licence, included) |

There is no build step. All paths are relative, so it works under a GitHub Pages project address. To try it: `python3 -m http.server`, then open `http://localhost:8000`. Opening `index.html` directly will not load the 3D or the fares.

## Change a fare
Edit `data/fares.json`. Change the number, then set `"confirmed": true` and `"checkedOn": "2026-12-26"` once you have seen that fare on the official ticket site. Until then the page says "Not yet confirmed".

No official API or open fare feed was found (December 25, 2026). The railway's site has a fare list for the eastern zone, but its figures look lower than the fares newspapers reported from December 20, 2025, so it was not used. Don't scrape the ticket site or use its private endpoints.

Fares to look at first, because sources disagree:
- Dhaka to Cox's Bazar: 1,443, 1,449 and 1,450 are all reported for SNIGDHA
- Suborno Express: from a travel guide, not a newspaper, apart from SNIGDHA

## Add a photo
1. Save it in `photos/`, for example `photos/snigdha-suborno-1.jpg`.
2. Add an entry to the `photos` list in `data/photos.json`:

```json
{
  "class": "SNIGDHA",
  "train": "Suborno Express",
  "date": "2026-12-30",
  "file": "photos/snigdha-suborno-1.jpg",
  "credit": "Name the person wants shown",
  "permission": true,
  "permissionNote": "Said yes by message on December 30, 2026"
}
```

A photo stays hidden unless `permission` is `true` and `file`, `credit` and `permissionNote` are filled in. The file is public once uploaded, so don't upload a photo before the person agrees. Avoid faces. Never copy photos from other sites.

## If the address changes
The files assume `https://intelqong.github.io/bangladesh-railway-seat-classes-3D/`. If the repository gets another name, replace that address in `index.html`, `sitemap.xml` and `robots.txt`.

## Being found on Google
Google reads the text on the page, so the class names, plain explanations and Bangla matter more than the repository name. After publishing, add the address to Google Search Console and submit `sitemap.xml` there. Under a project address, search engines don't read this `robots.txt`; it starts to work with a custom domain.

## What's next
1. Try the 3D on a phone and have the Bangla checked.
2. Confirm the fares on the official ticket site.
3. Turn on GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`. The repository has to be public on a free GitHub plan.
4. Collect photos with permission, then correct the seat sizes in `coach.js`.
5. Later: 3D cabins for AC_S and AC_B.

## Sources
- Classes: https://www.seat61.com/Bangladesh.htm and https://railwayticketsbd.com/bangladesh-railway-seat-information/
- Fares: https://en.prothomalo.com/bangladesh/5nmvkt098y and https://unseenbd.com/en/train/suborno-express-702

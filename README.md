# Bodh Gaya: a scroll-driven visual essay

A six-chapter web experience about the Mahabodhi Temple Complex, built by Rznies Sharma for the Afterstill portfolio. The camera moves through layered 4K WebP illustrations. Foreground wipes connect the scenes without cutting to a new page.

![Opening chapter of Bodh Gaya](cover.jpg)

## Run locally

```sh
python -m http.server 8125 --bind 127.0.0.1
```

Open http://127.0.0.1:8125 in a browser. Scroll, use the chapter buttons, or open History & Archives for the timeline and Seven Sacred Weeks. No build step or API keys.

The scene engine lives in `app.js`; `data.js` contains the editorial timeline. A scroll-position timeline coordinates the six chapters and four perspective wipes; GSAP smooths the camera and pointer motion. The experience also supports reduced motion.

## Sources and rights

The scene plates are project illustrations, not documentary photographs. This edition links to public references rather than republishing the original project's photo archive. Historical context: [UNESCO World Heritage Centre](https://whc.unesco.org/en/list/1056/). Bundled GSAP retains its copyright notice and uses the [GSAP Standard License](https://gsap.com/standard-license/). This is an independent portfolio project.

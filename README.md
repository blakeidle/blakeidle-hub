# blakeidle-hub

Static site for https://hub.blakeidle.com: shared public apps and concepts in one place. Credit is equal. Blake is a contributor, not the owner.

- `index.html` is the hub home (Live beta, apps, pages being restored, TechJelly summary, shared footer).
- `beta/` is the Concept Impact map (`index.html` and `concepts.json`) and the spark-share illustration (`spark-share/`).
- `levels/` is the spark page. It stays self-contained: the spark math runs in the browser and is not sent anywhere.
- `gods-kingdom/` is God's Kingdom: Universal Bible & Visual Learning.
- `music/` is the song correlation page.
- `files/` is the counts-only files-by-subject page. It shows counts and sizes, not file names.
- `CNAME` sets the custom domain for GitHub Pages (`hub.blakeidle.com`). Do not change it for another domain.

The home page, the Concept Impact beta, God's Kingdom, and the song page load Bootstrap and Font Awesome from their public CDNs. The levels page and the files page do not.

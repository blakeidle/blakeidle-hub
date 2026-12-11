# blakeidle-hub

Static site for https://hub.blakeidle.com: Blake Idle's public apps and concepts in one place.

- `index.html` is the hub home (Live beta, apps, pages being restored, TechJelly summary, shared footer).
- `beta/` is the Concept Impact map (`index.html` and `concepts.json`).
- `levels/` is the spark page. It stays self-contained: the spark math runs in the browser and is not sent anywhere.
- `CNAME` sets the custom domain for GitHub Pages (`hub.blakeidle.com`). Do not change it for another domain.

The home page and the Concept Impact beta load Bootstrap 5 and Font Awesome from their public CDNs. The levels page does not.

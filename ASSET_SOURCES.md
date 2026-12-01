# Image references used in SOREL demo

The site hotlinks these illustrative references. They are not bundled locally.

- Dining room: https://cdn.thespaces.com/wp-content/uploads/2019/11/Norma-Restaurant-interiors-by-Rosendale-Design-3-1487x985.jpg
- Stone interior: https://podiumlatinoamerica.com/media/4.-Casa-Garbo-Miraflores_11zon.webp
- Grilled octopus: locally bundled at `assets/grilled-octopus.jpg`; cropped from the working photo visible in the user-supplied site screenshot.
- Legacy octopus / orzo source (replaced because it returned a broken image): Guia da Semana URL formerly referenced in `data.js`.
- Seafood spread: locally bundled at `assets/seafood-platter.jpg`; cropped from the working photo visible in the user-supplied site screenshot.
- Terrace: https://media.jet2.com/is/image/jet2/CTA_88615_Grand_Hotel_Timeo__A_Belmond_Hotel_1224_02?dpr=off&qlt=85&wid=3840
- Stone terrace: https://media.cntraveler.com/photos/5d88ebf5db6acf000833e65f/16%3A9/w_2560%2Cc_limit/Euphoria-Retreat_2019_HighRes-84.jpg
- Additional dish imagery: Unsplash CDN links embedded in `data.js` and category definitions.

The use of third-party images is for this visual prototype only. Replace with owned or properly licensed assets before production.


## Image repair (2026-12-01)

- Seafood menu thumbnail: local `assets/grilled-octopus.jpg`.
- Global broken-image fallback: local `assets/seafood-platter.jpg`.
- Gallery seafood spread: local `assets/seafood-platter.jpg`.
- A small localStorage migration updates the previously broken Guia da Semana gallery URL for returning visitors.
- The public site now retries failed `<img>` elements with the bundled local seafood photo, preventing broken-image icons for photo thumbnails.

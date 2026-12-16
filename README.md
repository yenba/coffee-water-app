# Coffee Water App

**Direct Dosing Recipe Picker & Calculator** for nerds who build their own coffee water.

This tool helps you calculate how many minerals to add directly into water to achieve specific water hardness (GH) and alkalinity (KH) levels for brewing coffee. All calculations happen instantly in your browser — no data is sent anywhere.

## Features

- **Recipe Picker**: Browse well-known water recipes as cards. Set your water amount and minerals at the top, and every card shows how many grams of each mineral to add. Sort and filter by GH and KH.
- **Recipe Builder**: Create your own recipe by entering your desired GH and KH values. Save it and it appears in the Recipe Picker, where you can edit or delete it.
- **GH/KH Lookup**: The reverse calculator — enter the grams you used and it tells you the resulting GH and KH of your water.
- **Mixed hardness salts**: Pick a second hardness salt and the percent of GH it supplies, for example 70% Epsom salt and 30% calcium chloride. Every page uses the split.
- **Concentrates**: Small doses are hard to weigh. Dissolve a larger amount of each salt in a bottle, enter the bottle size and the grams you dissolved, and the page gives the mL of each concentrate to add. The 500 mL and 10 g it starts with are only starting values; enter your own.
- **Share links**: The Share button copies a link that opens the recipe in the Recipe Builder.
- **Preferences**: Units, theme, and backup: download or upload a JSON file, or copy a text code. Custom recipes are stored only in your browser (localStorage), so back them up.

GH and KH are in ppm (mg/L) as CaCO3. Gallons are US gallons. Doses assume distilled or reverse-osmosis water and food-grade salts.

## Development

This is a React application built with TypeScript and Vite. It uses Tailwind CSS for styling.

```bash
npm ci            # install dependencies from the lockfile
npm run dev       # start the development server
npm test          # run the tests (Vitest)
npm run lint      # run ESLint
npm run build     # type-check and build to dist/
```

The build also writes `dist/sw.js` (an offline cache with a file list from the build) and a Content-Security-Policy tag in `dist/index.html`; see `build/pwa-plugin.ts`.

## Deployment

Every push to `main` runs lint, tests and the build, then deploys `dist/` to GitHub Pages (`.github/workflows/deploy.yml`). Pull requests run the same checks without deploying (`.github/workflows/ci.yml`). The site uses relative paths and hash routes, so it works from a custom domain or a GitHub Pages project URL.

## Links & Resources

- [Espresso Aficionados Discord](https://discord.gg/espresso)
- [Jonathan Gagné — Water for Coffee Extraction](https://coffeeadastra.com/2018/12/16/water-for-coffee-extraction/)
- [Espresso Aficionados — Water](https://espressoaf.com/guides/water.html)
- [Barista Hustle — DIY Water Recipes Redux](https://www.baristahustle.com/blog/diy-water-recipes-redux/)

## Credits

Made possible by the fantastic work of:
- **Sagebush** — Espresso Aficionados Discord
- **David Seng / The Espresso School**
- **Jonathan Gagné**

Huge thanks to y'all for doing the hard math and science!

## License

[MIT](LICENSE). The recipes and formulas come from the people and sources credited above.

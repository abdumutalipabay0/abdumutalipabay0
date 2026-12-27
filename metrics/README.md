# Pixel art counters

The profile reads the public itwalks gallery manifest and servo specifications, the number of trials per robot in its exam settings, merged Soup pull requests by abdumutalipabay0, and distinct dates and taxa in the Ayqyn CSV. The robot drawings are illustrations. The counters reflect every listed model.

GitHub Actions checks every six hours. It also runs after changes to this generator on main. Run **Refresh pixel art metrics** manually to request a fresh check. A failed data request or incomplete result leaves the published assets in place. A run with identical output creates no commit.

To reproduce locally with Node 24 and a signed-in GitHub CLI, run these commands in this directory.

```sh
npm ci --ignore-scripts
npm test
npm run refresh
```

The renderer changes the three project GIFs, the static PNGs for reduced motion, and the corresponding image descriptions. The skyline with the puppy does not change by itself: `node skyline.cjs` draws it.

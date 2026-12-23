# Tessellation studio

Design Escher-style tessellations in the browser. Shape one tile, and the whole pattern follows, on the sphere, in the Euclidean plane or in the Poincaré disk.

![Tessellation studio showing stingrays tiling the hyperbolic plane](docs/screenshot.png)

![Sixty identical tiles covering a sphere](docs/sphere.png)

## Run it

There is no build step and there are no dependencies. The page uses ES modules, so it needs a local server rather than opening `index.html` directly:

```sh
npm start        # python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any static host works, including GitHub Pages from the repository root.

```sh
npm test         # needs Node 22 or later
```

## Symmetry groups

| Type                    | Free edges                                  | Geometry                                                                   |
| ----------------------- | ------------------------------------------- | -------------------------------------------------------------------------- |
| p1, four or six sides   | 2 or 3                                      | Euclidean                                                                  |
| p2                      | 1, plus 2 edges symmetric under a half turn | Euclidean                                                                  |
| pg                      | 2                                           | Euclidean                                                                  |
| cm                      | 1                                           | Euclidean                                                                  |
| _pqr_, rotations        | 2                                           | 1/p + 1/q + 1/r greater than 1: sphere; equal: Euclidean; less: hyperbolic |
| _p\*q_, mirror creature | 1                                           | 2/p + 1/q greater than 1: sphere; equal: Euclidean; less: hyperbolic       |

Orders run from 2 to 8. On the sphere the pattern is finite, for example 60 tiles for 532.

## How it works

- **Isometries.** All three geometries use z ↦ (az + b) / (K b̄z + ā), with K = 1 for the disk, K = 0 for the plane and K = −1 for the sphere in stereographic coordinates. A flag marks orientation-reversing maps.
- **Edges.** A base edge is a spline in coordinates where the undeformed edge is the geodesic from 0 to 1. The other sides are its images under the group, so tiles fit by construction. An outline that crosses itself still overlaps its neighbours, and the app warns about that.
- **Colours.** A perfect _n_-colouring is a homomorphism σ from the symmetry group to Sₙ, with tile _g_ coloured σ(g)(0). The app searches for σ from a presentation of the group, requires edge-neighbours to differ, and prefers colourings where tiles meeting at a corner differ too. If none exists, tiles are coloured greedily.

## Code

| File               | Contents                                      |
| ------------------ | --------------------------------------------- |
| `src/geometry.js`  | Isometries                                    |
| `src/groups.js`    | Tiles, generators and relations for each type |
| `src/colouring.js` | Search for perfect colourings                 |
| `src/tile.js`      | Splines, tile outline, markings               |
| `src/render.js`    | Visible tiles and painting                    |
| `src/export.js`    | SVG and PDF output                            |
| `src/stl.js`       | Printable ball with the lines cut as grooves  |
| `src/designs.js`   | Presets, palettes, design validation          |
| `src/app.js`       | Interface                                     |

The latest design is saved in the browser's local storage. To keep or share one, use **Save or load the design as text**.

## Licence

[MIT](LICENSE)

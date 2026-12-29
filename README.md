# Nepal Digital Systems website

Static site built with Astro. 3D uses three.js, loaded only on the homepage and project pages.

- `npm run dev` starts the site at http://localhost:4321. `/studio` (dev only) previews every 3D model.
- `npm run build` writes the finished site to `dist/`, ready for any static host.
- `npm run check` checks links, anchors, images and headings in `dist/`.
- `npm run renders` re-renders the project card images after a model changes (dev server must be running).

## Where things are
- `content/*.json`: services, projects, posts, contact details, legal text
- `src/styles/global.css`: colours, type and spacing
- `src/three/`: hero scene, studio lighting, materials, and one file per product in `models/`
- `old-site-images/`: images from the previous site that this one does not use

The contact form, job list and applications use the existing API at api.nepaldigital.systems.

## Homepage opening
`src/components/HeroScene.astro` holds the logo intro and the pinned scroll; `src/three/scene.ts` is the 3D scene. `npm run renders` also refreshes its still image.

## Before launch
- Send one real contact message and one job application from the new domain (the API must accept requests from it).
- Confirm: current logo (team shirts show a different one), office address (Lalitpur or Kathmandu), WhatsApp number +977 9851280029, and the "50+ products", "20+ engineers" and "millions of end-user devices" claims.
- Decide on the About page dinner photo (people holding beers) and fix the garbled blog post sentence.
- Check the 3D models against the real products, and test the homepage on a real phone.
- Redirect old `/jobs/...` links to `/careers`, and `/services/IoT` to `/services/wireless-technology-integration` if the host is case-sensitive.

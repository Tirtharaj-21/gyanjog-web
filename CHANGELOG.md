# Change log

## React/Vite to Next.js App Router

- Replaced the Vite entry point and React Router route table with App Router route files for all existing static and dynamic route patterns.
- Added a small router compatibility adapter so existing `Link to`, `useParams`, `useNavigate` and `useLocation` call sites use Next.js navigation primitives.
- Preserved the original `src/components`, `src/pages`, `src/data`, CSS and public assets.
- Converted existing `<img>` elements to `next/image`; added width/height and responsive `sizes` hints. The YouTube thumbnail host is explicitly configured.
- Replaced the client-side SEO head mutation component with the Next.js Metadata API. The old `SEO` component and its page-level calls were removed after metadata moved into the App Router page files.
- Added site configuration, canonical metadata, social cards, sitemap, robots, manifest, `llms.txt`, JSON-LD and error/loading/not-found routes.
- Corrected four branch image references whose extension/case did not match the actual public asset names: Santipur, Behala, Howrah and Sinthee.
- No visible page copy, colors, typography definitions, spacing rules, animations or section ordering were intentionally redesigned.

## Not yet verified

- Production dependency installation, lint and build (npm registry DNS unavailable in this environment).
- Full browser-based interaction regression testing and screenshot pixel-diff comparisons.
- Real-world image optimization, Core Web Vitals and source-view validation after deployment.

- Removed unused legacy modules (`src/data.js`, `src/components/About.jsx`, `Hero.jsx`, `ImageWithFallback.jsx`, `faculty.jsx` and `ProfessionalCourseDetails.jsx`) after confirming they were not imported by any route or component.

## Source version used

- The final migration was rebuilt from the subsequently uploaded `src.zip` after a file-by-file comparison showed it differed from the source directory in the original full ZIP. The latest `src.zip` is authoritative for app source; the original full archive supplies public media and package configuration.

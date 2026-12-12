# Source audit – latest uploaded `src.zip`

The latest `src.zip` was treated as the authoritative application source. The original full ZIP was used for `public/` assets and the project dependency configuration. The original full ZIP passed ZIP integrity testing; the new `src.zip` also passed ZIP integrity testing.

## Source structure

```text
src/
├── App.jsx
├── main.jsx
├── components/
│   ├── About.jsx                 [unused in the route tree]
│   ├── Banner.jsx
│   ├── Branches.jsx
│   ├── Contact.jsx
│   ├── Courses.jsx
│   ├── Footer.jsx
│   ├── Gallery.jsx
│   ├── Govt.jsx
│   ├── Header.jsx
│   ├── Heading.jsx
│   ├── Hero.jsx                  [unused in the route tree]
│   ├── ImageWithFallback.jsx     [only used by unused About]
│   ├── IntroAnimation.jsx
│   ├── ProfessionalCourseDetails.jsx [unused in the route tree]
│   ├── Recognition.jsx
│   ├── Reviews.jsx
│   ├── ScrollToTop.jsx
│   ├── SEO.jsx                   [replaced by Metadata API]
│   ├── Team.jsx
│   ├── Trust.jsx
│   ├── Videos.jsx
│   ├── VideoShowcase.jsx
│   ├── faculty.jsx               [unused duplicate]
│   └── motion/
│       ├── Counter.jsx
│       ├── Highlights.jsx
│       ├── Marquee.jsx
│       ├── Motion.jsx
│       ├── Progress.jsx
│       ├── Reveal.jsx
│       ├── SplitWords.jsx
│       ├── Stats.jsx
│       ├── Watermark.jsx
│       ├── useGlow.js
│       ├── useInView.js
│       └── useSpy.js
├── data/
│   ├── constants.js
│   ├── governmentCourseDetails.js
│   ├── professionalCourseDetails.js
│   └── siteData.js
├── data.js                       [unused duplicate]
├── pages/
│   ├── BranchDetailsPage.jsx
│   ├── BranchesPage.jsx
│   ├── ChairmanPage.jsx
│   ├── ContactPage.jsx
│   ├── CoursesPage.jsx
│   ├── GalleryPage.jsx
│   ├── GovernmentCourseDetailsPage.jsx
│   ├── GovernmentCoursesPage.jsx
│   ├── GyanjogPage.jsx
│   ├── Home.jsx
│   ├── ProfessionalCourseDetailsPage.jsx
│   ├── ProfessionalCoursesPage.jsx
│   ├── RecognitionPage.jsx
│   ├── TeamPage.jsx
│   └── VideosPage.jsx
├── responsive-fix.css
└── styles/
    ├── animations.css
    ├── chairman.css
    ├── global.css
    ├── gyanjog-card.css          [only used by unused About]
    └── gyanjog.css
```

Public assets retained from the original full archive:

```text
public/
├── assets/       logos, faculty portraits and institution imagery
├── branches/     branch images
├── images/       event and seminar imagery
├── videos/       gyanjog_video.mp4
├── robots.txt    [replaced by app/robots.js]
└── sitemap.xml   [replaced by app/sitemap.js]
```

## Routes found in `src/App.jsx`

There are **15 route patterns**: 12 static routes and 3 dynamic route patterns.

| Route | Page |
|---|---|
| `/` | Home |
| `/chairman` | Chairman |
| `/about-gyanjog` | About Gyanjog |
| `/recognition` | Recognition |
| `/courses` | Courses |
| `/courses/government` | Government courses |
| `/courses/government/:courseSlug` | Government course detail |
| `/courses/professional` | Professional courses |
| `/courses/professional/:slug` | Professional course detail |
| `/videos` | Videos |
| `/branches` | Branch listing |
| `/branches/:slug` | Branch detail |
| `/team` | Team |
| `/gallery` | Gallery |
| `/contact` | Contact |

The source data contains 24 branch records, 4 government course details and 6 professional course details. Those dynamic detail pages are included in `generateStaticParams` and the sitemap.

## Components, hooks and state

- Shared layout: Header, Footer, IntroAnimation, ScrollToTop, Progress and floating WhatsApp action.
- Page sections: Banner, Branches, Contact, Courses, Gallery, Govt, Recognition, Reviews, Team, Trust, Videos and VideoShowcase.
- Motion components: Counter, Highlights carousel, Marquee, Reveal, SplitWords, Stats, Watermark and Progress.
- Custom hooks: `useGlow`, `useInView`, `useSpy`.
- Component-local state: mobile navigation, contact form, branch search, gallery lightbox, team filters, video hover previews and carousel state.
- Context/store: no React Context, Redux, Zustand or other global state store found.

## Forms, APIs, auth and environment

- Contact form: client-side state and validation followed by a `mailto:admin@gyanjog.org` handoff. It is not backed by an API in the supplied source.
- API calls: no application `fetch`, Axios client or API endpoint integration found.
- Authentication: no auth flow or protected route found.
- Environment variables: none referenced by the source.
- External integrations: YouTube iframe/video embeds, Google Maps links, Google Reviews link, WhatsApp, `tel:` and `mailto:` links.

## Third-party libraries

Original project configuration declared React 18.3.1, React DOM 18.3.1, React Router DOM 7.18.5, Lucide React 0.468.0, React Icons 5.7.0, Vite 6.0.5 and `@vitejs/plugin-react` 4.3.4. The Next.js project removes Vite and React Router dependencies, uses Next.js 16.5.1 and React 19.2.x, and retains Lucide React and React Icons.

## Client and Server Component split

- Server Components: root layout, route page wrappers, Metadata API, JSON-LD renderer, sitemap and robots generators.
- Client Components: existing page component trees, Header, Footer, IntroAnimation, ScrollToTop, progress/glow/motion, search/filter controls, gallery/lightbox, video previews and contact form.
- Browser-dependent code (`window`, `document`, `IntersectionObserver`, `matchMedia`, event listeners and `window.Image`) stays within client component effects or event handlers.

## Migration risks and mitigations

| Source risk | Mitigation |
|---|---|
| React Router `Link`, `useParams`, `useNavigate`, `useLocation` | `lib/router-compat.js` delegates to Next.js navigation primitives while preserving existing `to` usage |
| `window`/`document`/browser APIs | Page component trees are client boundaries; effects run after mount |
| Gallery uses the browser `Image` constructor | Qualified as `window.Image` to avoid colliding with the `next/image` import |
| SEO component mutates `document.head` | Replaced by route-level Metadata API and server-generated JSON-LD |
| CSS cascade and page-specific styles | Original CSS moved to root `styles/` and imported centrally; no intentional style redesign |
| Branch image extension/case mismatch | Updated four source references to match the actual public filenames |
| YouTube thumbnails are remote | Added a narrow `img.youtube.com` image remote pattern |
| Contact form is `mailto`, not API-backed | Preserved existing behavior; no backend invented |

Unused source modules were removed only after checking the route/component import graph: `data.js`, `About.jsx`, `Hero.jsx`, `ImageWithFallback.jsx`, `ProfessionalCourseDetails.jsx`, `faculty.jsx` and the CSS used only by the unused About component. The `SEO` component was replaced by Next metadata. The original Vite `App.jsx` and `main.jsx` entry points are not part of the App Router project.

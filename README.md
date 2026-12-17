# Gyanjog Group – Next.js App Router migration

This project uses the latest uploaded `src.zip` as the authoritative application source and the original full archive for its public assets and project configuration. It migrates the supplied React 18 + Vite website to **Next.js 16.5.1 (stable), App Router, JavaScript**. Existing page components, CSS, course/branch data, media and assets are retained. The original visual styles have not been intentionally redesigned.

## Requirements

- Node.js 20.9 or newer (Node.js 22 LTS recommended)
- npm 10 or newer

## Setup and run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run lint
npm run build
npm start
```

The supplied migration environment could not reach `registry.npmjs.org` (DNS `EAI_AGAIN`), so dependencies could not be installed here and a production build/lint run could not be completed in this session. Run the commands above in a network-enabled environment before deployment. `npm install` will create the platform-specific `package-lock.json` for this migrated dependency tree.

## Deploy to Vercel

1. Push this project to a Git repository.
2. Import the repository in Vercel.
3. Keep the framework preset as **Next.js**.
4. Use `npm install` for install and `npm run build` for build.
5. Add the `DB_*` environment variables from `.env.example` (needed only by the `/watch` video pages).
6. Confirm the production domain in `constants/siteConfig.js` before launch. The supplied source used `https://gyanjog-web.vercel.app` for canonical URLs and metadata.

## Environment variables

See `.env.example`. The `DB_*` variables configure the server-side MySQL connection (`lib/db.js`) used by the direct video pages `/watch/video/[id]` and `/watch/youtube/[id]`; do not place secrets in `NEXT_PUBLIC_*` variables.

`LESSON_VIDEO_BASE_URL` is the HTTPS address of the folder that holds the lesson MP4 files for `/student-videos`, for example `https://<video-host>/web/video`. It cannot be `https://gyanjog.org/web/video`, because `/web/*` redirects to the home page. Lesson pages are pre-rendered, so redeploy after adding or changing it; until it is valid they show "This video is not available yet". The rest of the site needs no environment variables.

## Folder structure

```text
app/                 App Router pages, metadata, sitemap, robots, manifest, error states
components/           Shared layout and JSON-LD renderer
constants/            Central site configuration
hooks/                Reserved for shared custom hooks
lib/                  Router compatibility and SEO/schema helpers
styles/               Original global, animation, page and responsive CSS
public/               Original images, videos, icons, robots-facing llms.txt
services/              Reserved for future server/API integrations
src/components/        Preserved React UI and motion components
src/data/              Existing course, branch, faculty and site data
src/pages/             Existing page implementations, now rendered by App Router
utils/                 Reserved for shared utility functions
```

## Add a new page with SEO metadata

1. Create `app/new-route/page.js`.
2. Import the page component (or build a Server Component if no interactivity is required).
3. Export metadata using `createMetadata` from `@/lib/seo`.
4. Render `JsonLd` with `pageSchema` and include a breadcrumb trail.
5. Add the route to `app/sitemap.js` if it is not generated from a data collection.

Example:

```jsx
import NewPage from "@/src/legacy-pages/NewPage";
import JsonLd from "@/components/JsonLd";
import { createMetadata, pageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: "New Page | Gyanjog Group",
  description: "A concise description of the new page.",
  path: "/new-route",
});

const schema = pageSchema({
  title: "New Page | Gyanjog Group",
  description: "A concise description of the new page.",
  path: "/new-route",
  breadcrumbs: [
    { name: "Home", path: "/" },
    { name: "New Page", path: "/new-route" },
  ],
});

export default function Page() {
  return (
    <>
      <JsonLd data={schema} />
      <NewPage />
    </>
  );
}
```

## Important implementation notes

- The latest `src.zip` was used for all migrated application components, pages and data; the original full archive supplied the public assets and package configuration.
- The original visual CSS and page components are retained. Interactive legacy page trees are client boundaries; route layouts, metadata, JSON-LD, sitemap and robots are server-generated.
- `lib/router-compat.js` adapts the legacy `to` prop and router hooks to Next.js `Link`, `usePathname`, `useParams` and `useRouter` while keeping existing page code stable.
- The old client-side `SEO` component and its page-level JSX calls were removed; page metadata is emitted by Next.js Metadata API.
- Local image tags have been migrated to `next/image`; YouTube thumbnail images are allowed through a narrow `img.youtube.com` remote pattern.
- The source's broken branch image suffix/case references were corrected to match the actual files in `public/branches/`.
- No FAQ section was added because the original UI has no visible FAQ component and adding one would change the design. Add a visible FAQ only after content and UI approval; then add FAQPage structured data only when it matches the visible questions and answers.
- Verify that `siteConfig.url`, contact details and social profiles are still correct before production. The organization address in structured data comes from the supplied site footer; verify it before production.

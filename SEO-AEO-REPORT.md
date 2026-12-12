# Gyanjog Group – SEO and AEO implementation report

## Implemented

- Per-route Next.js Metadata API metadata: title, description, canonical URL, robots directives, lightweight keywords, Open Graph and Twitter card metadata.
- Central site configuration in `constants/siteConfig.js`.
- Server-generated `app/sitemap.js` and `app/robots.js`.
- Explicit crawl access for GPTBot, PerplexityBot, Google-Extended and ClaudeBot, while allowing general crawlers.
- `/llms.txt` describing the institution, major routes and verified contact channels present in the source.
- Server-rendered JSON-LD for EducationalOrganization and WebSite at the root; WebPage and BreadcrumbList per route; Course on course detail routes.
- `next/image` migration, remote YouTube thumbnail allow-list, `next/font` font loading and viewport metadata.
- Semantic landmarks and existing headings are preserved rather than rewritten, to avoid changing visible content or layout. Pages without a source H1 receive a visually hidden, page-specific H1 so the visual layout remains unchanged.

## Per-page metadata

| Page | Title | Description |
|---|---|---|
| Home | Gyanjog Group \| Psychology, Counselling & Professional Training | Discover psychology, counselling, mind-science and professional training programmes at Gyanjog Group. Explore our courses, faculty and educational initiatives. |
| Chairman | Chandan Chakraborty \| Founder & Chairman of Gyanjog | Learn about Chandan Chakraborty, Gyanjog's Founder and Chairman, his work in clinical psychology, child psychology, counselling and psychological education. |
| About | About Gyanjog Group \| Education, Psychology & Training | Learn about Gyanjog Group, its educational mission, psychology programmes, counselling initiatives and professional skill development activities. |
| Recognition | Recognition and Approvals \| Gyanjog Group | Explore Gyanjog Institute's certificates and official recognition. |
| Courses | Our Courses \| Gyanjog Group | Explore government courses and professional courses offered through Gyanjog. |
| Government courses | Government Courses \| Gyanjog Group | Explore government-recognised and professional training programmes offered through Gyanjog. |
| Professional courses | Professional Courses \| Gyanjog Group | Explore professional psychology, counselling, NLP and personal development courses offered by Gyanjog. |
| Videos | Videos and Lectures \| Gyanjog Group | Watch educational videos, lectures, seminars and learning sessions from Gyanjog. |
| Branches | Our Branches \| Gyanjog Group | Find Gyanjog study centres and branches across West Bengal. |
| Branch detail | `{branch name} Branch | Gyanjog Group` | Visit Gyanjog `{branch name}` branch. Find branch address, contact numbers and branch head information. |
| Team | Our Team \| Gyanjog Group | Meet the trainers, faculty and team members of Gyanjog Group. |
| Gallery | Gallery \| Gyanjog Group | Explore photographs and memorable moments from Gyanjog programmes and activities. |
| Contact | Contact Us \| Gyanjog Group | Contact Gyanjog Group for course information, admissions and educational enquiries. |
| Government course detail | `{course title} | Gyanjog Group` | First course objective, when available. |
| Professional course detail | `{course title} | Gyanjog Group` | Existing course overview. |

## Structured data

- `EducationalOrganization`: institution name, alternate name, website, logo, description, phone, email and source-provided social profiles.
- `WebSite`: site name and URL.
- `WebPage`: each route's title, description, canonical URL and publisher relationship.
- `BreadcrumbList`: route hierarchy.
- `Course`: government and professional course detail pages.
- Branch detail pages: `EducationalOrganization` + `LocalBusiness` entities using the branch address and phone exactly as supplied in the source data.

The Organization schema uses the institution address, phone, email and social profiles published in the supplied footer. No `SearchAction` was added because the supplied site does not expose an on-site search feature. Branch-level `LocalBusiness` schema uses the supplied address string as `streetAddress`, the first listed branch phone and country `IN`. Confirm/normalize each branch address before relying on rich local search features.

## AEO decisions

- Existing course detail pages already expose structured sections, module lists, duration and course information. These are retained.
- No new FAQ block or FAQPage schema was added because the current interface has no visible FAQ section; adding one would violate the pixel-identical UI requirement. This is a recommended follow-up after content/UI approval.
- Existing visible copy was not rewritten into question headings or answer-first paragraphs because the user explicitly prohibited content changes.

## Further recommendations

1. Verify the canonical production domain and set it in `constants/siteConfig.js`.
2. Verify the institute's legal name, address, phone, email and official social profile URLs; then confirm and normalize the existing `PostalAddress` values before launch.
3. Connect Google Search Console and Bing Webmaster Tools; submit `/sitemap.xml` and monitor indexing and Core Web Vitals.
4. Validate JSON-LD with Schema.org Validator and Google Rich Results Test after deployment.
5. Add approved visible FAQs to high-intent course pages and only then add matching FAQ structured data.
6. Add unique, fact-checked course descriptions and verified accreditation details; earn relevant education/psychology backlinks.
7. Review image dimensions and LCP priorities against real production pages after deployment.

## Verification status

Both uploaded archives passed ZIP integrity testing. Source-level migration generated for **15 route patterns** (12 static routes and 3 dynamic route patterns), 24 branches, 4 government course details and 6 professional course details. A Babel JSX syntax pass covered 76 JavaScript files with zero parse errors; local imports and literal asset references resolved, and no raw `<img>` or `react-router-dom` references remain. **`npm install` could not complete** because DNS resolution for `registry.npmjs.org` failed (`EAI_AGAIN`); therefore `npm run lint` and `npm run build` could not run (`eslint` and `next` executables were not installed). Browser-based feature checks, rendered-source checks, visual screenshot comparisons and runtime JSON-LD validation remain pending. Do not treat this project as production-verified until those checks pass in a network-enabled environment.

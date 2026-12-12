# Feature preservation and verification checklist

The table records what the source contains, how it is carried into the Next.js project, and what remains to be exercised in a browser. Source mapping is not a substitute for runtime QA.

| Feature found in source | Migration handling | Status |
|---|---|---|
| 15 route patterns: 12 static + 3 dynamic | App Router page files; dynamic branch/course slugs use `generateStaticParams` | Source mapping complete; runtime check pending |
| Responsive header and active navigation | Existing `Header` retained; router hooks adapted to Next navigation | Runtime check pending |
| Mobile menu, Escape key and scroll-based header state | Existing React state/effects retained in client boundary | Runtime check pending |
| Intro/loading animation | Existing `IntroAnimation` retained in shared layout | Runtime check pending |
| Scroll progress and glow effects | Existing `Progress` and `useGlow` retained in shared layout | Runtime check pending |
| Scroll-to-top and hash scrolling | Existing component retained; location hook adapted | Runtime check pending |
| Government course cards and detail navigation | Existing cards/data retained; route paths unchanged | Runtime check pending |
| Professional course cards and detail pages | Existing page/data retained; route paths unchanged | Runtime check pending |
| Course modules, details and enquiry links | Existing detail components retained | Runtime check pending |
| Branch listing search and dynamic detail pages | Existing search state/filter and no-results state retained; all 24 branch slugs generated | Runtime check pending |
| Branch portrait fallback | Existing fallback state and `onError` retained | Runtime check pending |
| Google Maps branch link | Existing external Maps URL construction retained | Runtime check pending |
| Team filters | Existing React state/filter logic retained | Runtime check pending |
| Reveal, counters and marquee motion | Existing motion components/hooks retained as client components | Runtime check pending |
| Gallery marquee, image preload and lightbox | Existing component retained; browser `Image` constructor qualified as `window.Image` after `next/image` migration | Runtime check pending |
| Gallery Escape-to-close behavior | Existing event listener retained | Runtime check pending |
| Home highlights carousel, dots, pointer swipe and autoplay | Existing motion component retained | Runtime check pending |
| YouTube video cards and hover previews | Existing iframe preview logic retained; thumbnail host allowed in `next.config.js` | Runtime check pending |
| Homepage MP4 showcase | Original `/videos/gyanjog_video.mp4` and video playback attributes retained | Runtime check pending |
| Contact form | Original client validation/state and `mailto:` submission retained; no backend/API exists in source | Runtime check pending |
| Reviews and social links | Existing external URLs retained | Runtime check pending |
| Floating WhatsApp action | Retained in shared layout | Runtime check pending |
| Footer navigation and contact details | Existing `Footer` retained | Runtime check pending |
| API calls and authentication | No application `fetch`/Axios API client or auth provider was found in the source scan | Not applicable to supplied source |
| Environment variables | No existing environment variables were referenced in source | `.env.example` added; runtime not applicable |

## Browser QA still required

- [ ] Compare desktop and mobile screenshots for all 15 route patterns against the original site.
- [ ] Test menu open/close, active states, Escape key, route navigation and hash scrolling.
- [ ] Test every course card and dynamic course detail URL.
- [ ] Test all branch cards, branch details, map links and portrait fallback behavior.
- [ ] Test team filters and every gallery interaction (marquee, image loading, lightbox, Escape).
- [ ] Test highlights carousel autoplay, previous/next, dots and pointer swipe.
- [ ] Test YouTube hover previews and the homepage MP4 on desktop/mobile.
- [ ] Submit the contact form and confirm the existing mail client handoff.
- [ ] Test WhatsApp, telephone, email, Google Reviews and social links.
- [ ] Confirm view-source contains rendered page text and not an empty root element.
- [ ] Validate metadata, canonical URLs and JSON-LD for every static and dynamic page.
- [ ] Run `npm install`, `npm run lint` and `npm run build` in a network-enabled environment.

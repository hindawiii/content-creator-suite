<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Frontend architecture
- Self-host the interface variable font through package CSS; keep editor font choices independent so interface reliability does not restrict content styling.
- Express interface colors and text sizes through global semantic tokens; chart and overlay styling must reference the same tokens to avoid page-specific palette drift.
- Keep primary mobile destinations and an accessible More dialog in the shared layout; preserve access to every section without shrinking navigation labels.
- Derive header branding and browser/PWA icons from the same approved logo; keep a lightweight 1200×630 public sharing rendition and add its absolute URL only to leaf metadata after the published origin is known.
- Cloud sync: localStorage stays the working store; signed-in users get a merged JSON snapshot in `user_snapshots` (CloudSync component, debounced push on `poston:storage-changed`). API keys are stripped before upload. Why: app must keep working signed out.
- Admin access is checked with the `has_role` database function on the signed-in user, never a client-side password.
- Background schedule reminders: devices subscribe via Web Push (`public/push-sw.js`, `push_subscriptions`); a managed 10-minute HTTP schedule calls `/api/public/jobs/send-reminders`, which reads schedules from `user_snapshots` and records `reminders_sent`. VAPID keys derive from the `VAPID_SEED` secret. Why: only signed-in users' schedules are visible to the server.
- Image tools (`/tools`, `src/lib/imageTools.ts`) run fully in the browser: background removal via transformers.js (BiRefNet_lite on WebGPU, lighter ormbg on CPU because BiRefNet exhausts WebAssembly memory), SVG via imagetracerjs, format conversion via Canvas; libraries load with dynamic import inside handlers. Why: free, no server cost, photos never leave the device, and permissive model licenses only.
- Design editor (`/editor`, `src/lib/designEditor.ts`) keeps text/badge layers as DOM overlays with fractional positions and redraws them on a Canvas for export. Why: Arabic shaping stays correct, text stays editable, no heavy editor library.
- Product ads composite the unchanged product locally over local or Gemini-generated empty backgrounds; persist PNG Blobs and text metadata in IndexedDB and pass an ID to the editor. Why: preserve product identity, avoid localStorage image limits, and keep Arabic text editable without uploading product photos.
- The clothing studio (`/clothing`) sends the garment and a preservation-focused prompt to Gemini image-to-image, and stores results in the design vault with a ghost-mannequin discriminator. Why: ghost mannequin output needs the garment reference, while separate kinds prevent clothing, carousel and ad galleries from mixing.
- Writing tools audit hooks with explicitly heuristic checks (not reach predictions), split source text without inventing claims, and export wrapped Arabic carousel text through the shared Canvas editor; carousel entries use a kind discriminator in the existing design vault. Why: work without API keys and preserve editable text without mixing carousel slides into product ads.
- Video advertising presets build editable prompts for the existing engines and require owner-supplied evidence for social proof; never change provider duration or imply Google endorsement. Why: distinct creative directions must not promise unverified model capabilities.
- The floating Post On assistant grounds AI answers in the current section guide and falls back to local Arabic guidance without a text key; spotlight tours use `data-tour` targets and must keep their controls inside the viewport. Why: guidance remains useful signed out and without keys without inventing product capabilities.

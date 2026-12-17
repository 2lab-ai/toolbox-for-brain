# Build and release

## Package contents

Only extension/ goes into the submission archive. The manifest is at the root. JavaScript is shipped as source. The packaging script sorts entries, normalizes permissions and timestamps, strips extra attributes, tests the archive and writes a SHA-256 checksum. A source checkout needs Node.js 22+, npm, zip and unzip.

## Verification

1. Run npm ci, npm test, npm run check and npm run zip.
2. Install the matching Playwright browser using npx playwright install --with-deps chromium. Run npm run ui for fixture-based English and Korean interface tests. Run npm run e2e for installed-extension tests. Set EDGE_BIN to the Microsoft Edge binary path to run those tests in Edge.
3. Exercise the [manual reviewer flow](../store/listing/edge-certification-notes.txt). Use a disposable profile. Check service worker errors, timers after sleep and optional filters on current YouTube markup. Automated tests use a local HTTP server and a deterministic YouTube HTML fixture.
4. The store images are checked in. To refresh them, install ImageMagick (convert, or set IMAGEMAGICK=magick for version 7), Inter and Noto Sans CJK KR and run npm run assets. Inspect all images. The UI renderer uses packaged HTML, CSS and worker logic with test domains, fixture browser APIs and isolated settings.
5. To refresh the bilingual [product films](../examples/focus-story/README.md), run npm run film with FFmpeg installed.
6. Run npm run kit. Only the smaller versioned extension ZIP is for upload. The companion kit holds listing copy, instructions, images, an offline bilingual video player and checksum.

## Publisher identity

The original [2lab-ai GitHub organization avatar](https://avatars.githubusercontent.com/u/214912133?v=4) is checked in as store/assets/src/2lab-ai.jpg. Its SHA-256 is 15cc0bfbd31c34f1a8417d13f68005744aa4d734e4760a6e20288ef1515972a9. Icons and the Edge store logo are resized grayscale PNGs. The extension loads no remote images. If the organization changes its avatar, replace the local source, update this checksum and rerun npm run assets.

## Delivery

- First submission is manual in [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview). Follow the [checklist](../store/listing/submission-checklist.md). Do not enable automated submission before the correct product exists.
- For a later release, update package.json, package-lock.json and extension/manifest.json together and review store text. Pushing a matching v-prefixed version tag verifies the commit, builds the ZIP, compares its unpacked contents to extension/ and creates a GitHub release.
- The optional Edge job is off unless the repository variable EDGE_SUBMIT_ENABLED is exactly true. It is for an existing product only. Provide EDGE_ADDONS_CLIENT_ID, EDGE_ADDONS_API_KEY and EDGE_ADDONS_PRODUCT_ID as repository secrets scoped to that product. Never put values in source. The job compares the package to the published release asset before submitting it for review. It cannot update listing text or create an extension. Enabled on 2026-12-17 for the live product (store ID 0RDCKGJ8Z9DT) with the Partner Center API key toolbox-for-brain-ci, which expires on 2027-02-27. Before then, renew it under Microsoft Edge → Publish API and update EDGE_ADDONS_API_KEY; an expired key fails the job with HTTP 401 while the GitHub release still stands. A tag pushed while an earlier submission is still in review fails the job with InProgressSubmission.
- CI and release workflows and scripts/edge-submit.mjs are adapted from [2lab-ai/zauthenticator](https://github.com/2lab-ai/zauthenticator/tree/f93497a4698fdecbb79a66f544091c36390e0385) under [its MIT notice](../scripts/LICENSE).

[Microsoft submission guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) · [Developer policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) · [Update API](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/api/using-addons-api)

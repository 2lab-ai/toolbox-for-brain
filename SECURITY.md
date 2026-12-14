# Security and trust

Review the packaged source under extension/. No application dependencies are bundled. The extension runs an isolated, packaged script on HTTP and HTTPS pages and frames. The service worker checks the sender’s extension ID and browser-provided frame and tab URLs. It answers the script with a boolean and accepts mutations only from the extension’s own pages. The YouTube filters and video controls run only on desktop YouTube. No code or rules are downloaded.

Grayscale blocking requires permission to run on the site. It limits interaction while the page continues loading and running its own scripts. Turn off grayscale for browser-managed request blocking. Browser-restricted pages may prevent content scripts from running.

For a private report use the repository Security tab when private reporting is available, or contact the publisher through the store. Do not post private browsing data or rule backups in a public issue.

See [the privacy policy](PRIVACY.md), [release checks](docs/release.md) and [Microsoft's Edge Add-ons policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies).

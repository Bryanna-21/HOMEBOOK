# HOMEBOOK source connectors, downloads and updates

## Source model

Sources are configuration entries in `src/features/sources/registry.ts`. The first source is Bilibili. The initial integration opens the provider's own search page with the user's query. It does not scrape search results, proxy video streams, bypass access controls, or copy provider-hosted content.

Bilibili's terms restrict automated scraping and downloading/copying unless expressly authorized. Add an API-backed in-app result connector only after confirming the provider's API authorization and permitted fields.

## Downloads

The Electron download manager accepts user-initiated direct HTTPS URLs, asks the user where to save the file, and reports progress. Bilibili domains and its known video/CDN domains are explicitly blocked. Only use direct links for content whose provider and rights holder permit downloading. Browser/mobile builds do not expose the Electron filesystem download manager.

## Automatic updates

The desktop main process uses Electron's built-in autoUpdater with the public GitHub update feed by default, or `HOMEBOOK_UPDATE_FEED_URL` when configured. The updater is only initialized in packaged Windows/macOS builds. Electron's native updater requires the appropriate installer/release format; Windows must use a supported Squirrel.Windows/MSIX package, and macOS updates require code signing. Linux uses its package manager. The current repository's development Electron shell is not itself a production installer pipeline, so release packaging and signed publishing must be completed before end-user auto-updates can be considered operational.

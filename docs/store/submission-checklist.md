# Chrome Web Store submission checklist

## One-time setup

- [ ] Register a developer account at https://chrome.google.com/webstore/devconsole
      (one-time USD 5 fee). 2-step verification must be on for the Google account.
- [ ] Complete the trader / non-trader declaration (required for EU users).
      A free personal project is usually "non-trader".
- [ ] Verify the contact email shown on the listing.
- [ ] Make sure the GitHub repository is public, so the privacy policy URL in
      `docs/store/listing.md` opens for reviewers.

## Every release

1. [ ] Bump `version` in `package.json`. The build copies it into the manifest;
       the store rejects an upload whose version is not higher than the last.
2. [ ] `npm test` and `npm run test:e2e` pass.
3. [ ] `npm run zip`: creates `release/unblock-copy-paste-right-click-v<version>.zip`.
4. [ ] Load `dist/` unpacked at `chrome://extensions` (Developer mode on) and
       try a real site: turn it on, right-click, copy, paste, then turn it off.
5. [ ] Upload the zip in the Developer Dashboard (Package > Upload new package).
6. [ ] First release only: fill in the Store listing and Privacy practices tabs
       from `docs/store/listing.md`, and upload the images from `assets/store/`.
7. [ ] Choose visibility (Public or Unlisted) and regions, then submit for review.

## What to expect in review

- Usually a few days. Optional host permissions keep it off the slower
  "broad host permissions" review path.
- Common rejection causes, all avoided by the current build: unused
  permissions, missing permission justifications, minified or obfuscated code,
  a vague single purpose, and descriptions that promise more than the
  extension does (do not claim it bypasses paywalls or DRM).

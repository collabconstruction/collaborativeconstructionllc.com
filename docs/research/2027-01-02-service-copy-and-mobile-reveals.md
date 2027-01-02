# Service copy and mobile reveal review

Reviewed January 2, 2027. Scope: owner-requested copy changes and text reflow during mobile service-section entrances. Prepared for owner review; this document does not authorize a production release.

## Competitor observations

These are builders' own marketing claims, not independently verified service quality. Their wording informed the emphasis, not copied website paragraphs.

- [Sea View Builders](https://www.seaviewbuilders.com/) emphasizes help before drawings exist, continuity through construction, craftsmanship and personal attention. Relevant lesson: welcome an early-stage homeowner instead of requiring plans in the opening sentence.
- [Clancy custom homes](https://clancyconstruction.com/custom-homes/) explicitly welcomes either its own design service or the client's architect. Its in-house design studio, cabinetry and staffing are Clancy's claims; none were imported into Collaborative Construction's copy.
- [Clancy renovations](https://clancyconstruction.com/renovations/) presents individual rooms and entire-house work together. Relevant lesson: show the full renovation scope rather than imply only kitchens and bathrooms.
- [CPP second-story additions](https://cppbuilders.com/exterior-remodeling/second-story-additions/) uses that service name and sells gaining space without moving. Its pricing, guarantees and service promises were not adopted.
- [B&D additions](https://www.banddconst.com/additions) uses “attached additions.” It is an intelligible industry description, but “Home additions” is a clearer first label for homeowners. “Second-story additions” is more specific than “Second stories.” ADUs remain a distinct service category, including attached or detached living space, as also described by [Clancy's ADU page](https://clancyconstruction.com/accessory-dwelling-units/).
- [REEF's addition archive](https://info.capecodbuilder.com/topic/addition) discusses building up versus out and planning around the property. Its relevant articles are dated 2012: useful examples of established terminology, not current market or regulatory evidence.

## Implemented copy decisions

- Kept the first What We Do paragraph unchanged. Replaced the following estimate-led paragraph with listening, practical advice, communication and care. Detailed estimates remain elsewhere in the project-process section.
- Replaced the additions introduction and changed the first two scope labels to Home additions and Second-story additions.
- Changed the renovation scope heading, added a Whole-home renovations tile using the existing icon and card design, and replaced the “behind the walls” bullet. No new project photograph or page was added.
- Rewrote the custom-home introduction and process summary to welcome clients with or without plans. Replaced the estimate-led first bullet with planning around the client's priorities, property and budget. The following two bullets remain unchanged at the owner's request.

## Mobile diagnosis and changes

The previous release constrained only the closing CTA. Other animated headings still inherited balanced wrapping and the reveal observer could show content before web fonts had finished changing text metrics. These are plausible causes of the reported two-line-to-one-line shift; the owner's exact iPhone Safari glitch was not reproduced on a physical device.

- Animated headings now use normal wrapping from the initial markup through the word-rise animation. Long headings can still occupy two lines; short ones are not forced into narrow balanced stacks.
- Reveal targets wait for `document.fonts.ready` before observing visibility. [The FontFaceSet readiness contract](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/ready) includes font loading and layout completion. Failed font loads still release the observer; reduced-motion and no-observer fallbacks stay immediate.
- Service editorial grids use explicit zero-minimum tracks at the existing mobile/desktop breakpoints. This is scoped to service pages and does not alter the homepage illustration layout.
- Word-rise, horizontal slide and fade animations remain active. No scroll-speed cancellation or replay behavior was added.

## Verification

- 210 JavaScript tests and 63 Python tests passed, including slow/failed font readiness, one-time entrances, fast scrolling and reduced-motion behavior. The root checkout's known URL-encoded-space test-path defect causes 14 unrelated test failures; the identical source passed in the established no-space validation copy.
- Production build and release-build verification passed.
- Chrome mobile previews at 320 and 390 pixels: all three service pages kept the same heading heights, word line positions and text-column widths before and after scrolling, with no horizontal page overflow.
- Deliberately delayed font responses by four seconds through a temporary local-only diagnostic proxy. At 390 pixels, Our Process stayed 31 pixels high with both words on the same line. Its words and blue-section body remained unrevealed while fonts loaded, then entered after loading. Temporary diagnostic code lives outside the repository and is not part of the release.
- Physical iPhone Safari confirmation remains desirable before calling the intermittent device-specific report conclusively resolved. Desktop review and screenshots accompany the development PR.

Next decision: owner reviews the local copy/layout proposal and authorizes a release if satisfied. No production, customer-record, analytics-account or scheduling changes are included.

# Mobile inquiry fixes — owner preview

Status: implementation prepared for review; not merged or deployed. The owner
requested a preview before production. Keep the current wording and design and
retain direct Calendly booking.

## Changes

- Keep Services open when focus moves from its trigger to a submenu link. The
  synchronous activeElement check previously hid the link before activation on
  narrow screens. Outside focus, outside clicks and Escape still close it.
- Pass validated campaign labels and a referrer origin to GA4 after consent.
  Keep page URLs free of query strings and preserve the existing denied advertising
  settings. No new tags, identifiers or tracking providers are added.
- Recognize the existing consultation page in inquiry/analytics context. Retain a
  service CTA's controlled project type on the short homepage form, while keeping
  a visitor's explicit selection on the consultation form authoritative.
- Keep a compact contact-details card above the form on phones/tablets. Move the
  existing noninteractive guidance below the form in source order. All existing
  homepage words and form controls are preserved.
- Give the desktop form a dedicated verification column beside the message and
  anchor Send inquiry at the bottom right. The widget uses a light theme and
  switches to its supported compact size in phone containers narrower than 300px.
- Retain the existing direct Calendly link. No website text, field labels or
  booking destination is rewritten.
- Remove the light-blue background behind the scrolling towns so the page
  background shows through. Keep the individual town pills and scrolling behavior.

At 390px width, the form starts about 722px below the contact section instead of
about 1,375px. Responsive checks at 320, 390 and 768px found no horizontal overflow;
the desktop form now aligns verification with the message and Send inquiry at
its bottom edge. Browser checks verified all
three service links and keyboard activation. These are Chrome responsive checks,
not a substitute for owner testing on a physical phone.

## Calendly description for the same approved release

The public event already offers available times, but its description still asks
visitors to wait for an invitation. The owner selected direct booking. Use this
matching description when the owner approves publishing the preview:

> Initial construction consultation with Collaborative Construction, LLC. This
> 30-minute Google Meet conversation is intended for homeowners and project owners.
> We'll discuss your project scope, location, anticipated timeline and next steps.
> This is an introductory meeting, not an on-site visit or a construction estimate.
> Completing your booking confirms the selected meeting time.

The description has not been applied to the live Calendly event during preview.
Do not change availability, connected calendars, reminders or event duration as a
side effect. No appointment or production inquiry has been submitted. One
synthetic inquiry was saved in the isolated local database; no email was sent.

## Validation

- 197 JavaScript tests passed on an exact candidate snapshot in a space-free
  validation directory; 63 Python tests passed.
- In the original checkout, 14 existing tests fail because URL pathnames retain
  `%20` for the space in the folder name. Those unrelated tests were not changed.
- Build, release-build verification and Wrangler dry run passed. The dry run
  verifies packaging only and does not establish authenticated production state.
- Homepage word counts, form-control attributes and the direct booking link were
  compared with the baseline and remained identical.
- New regression checks cover submenu focus, sanitized campaign/referrer fields,
  consent and local-preview gating, consultation attribution, service-type
  forwarding, explicit visitor selection, local email isolation and compact
  verification sizing.

Production GA4 receipt and a controlled real inquiry's storage/inbox receipt
remain untested. Cloudflare was inspected read-only on December 24: the active
Worker version is `76d3fb66-d5fa-4312-83b5-4dc704d94f63`; the public domain and
workers.dev address both serve the November release. The widget allows only
`collaborativeconstructionllc.com`, and the Worker has the expected secret binding.
Localhost and workers.dev are not authorized widget hostnames. No production
settings, secret values, bindings or hostname permissions were changed.

## One current local proposal

Run `npm run db:local` once for the synthetic local database, then `npm run preview`
and open `http://localhost:8787/`. Stop and restart the preview after rebuilding;
do not clean its assets directory while the server is using it.

The loopback-only adapter supplies Cloudflare's official public test widget key,
labels the browser tab “Local proposal” and disables preview caching. Its handler
receives only local assets/data bindings, with no email transport or provider
credentials. Sample inquiries stay on this computer. All built HTML retains the
production key, and release verification rejects testing keys in public pages.

The owner requested consistent guidance on every screen: the “Project enquiries”
box now appears below the form on desktop and phones, with the same wording and
navy/brass styling. The separate contact-details strip above the form remains compact.

## Review and release

Review the local preview and draft PR. Follow `docs/DEPLOY-LIVE.md` for any later
release. Merge and deployment require owner approval for that specific release.
Use the prepared `_deploy` overlay, preserve all bindings and excluded assets,
and verify the active Worker version and changed live content after deployment.
Record the previous version for an owner-authorized rollback. A branch push or
draft PR is not a production deployment.

## December 29 owner revisions

- Retain the compact contact guidance, with a brass ornament and display heading.
- Use navy and brass for the larger project-care statement.
- Replace all four process steps with the owner-approved homeowner-focused copy.
- Replace the Additions deck gallery with three Residential Exterior photographs.
- Retire the General Contractor Falmouth page and its footer link. The local canonical URL returns 404; legacy aliases continue to canonicalize to that unavailable URL. Remove it from current health/release page lists and structured-data fixtures. The overlay explicitly removes any crawled live copy, and release verification forbids the retired HTML files.
- Full suite: 197 passing tests in the space-free validation checkout. Build and release verifier pass across nine pages. Desktop and 390px browser layout checked. Production remains unchanged pending release approval.

## Inquiry follow-up and ADU retirement

The booking panel now explains that the team reviews inquiries and aims to reply promptly, without an unsupported response-time guarantee. Homepage grammar and Custom Homes bullet capitalization/FAQ repetition are corrected. The standalone ADU page is retired, removed from current release/health lists and structured-data fixtures, and explicitly excluded from the live overlay. The canonical local URL returns 404. ADUs remain a service within Additions.

Calendly event-description correction is authorized but blocked on company sign-in. No availability was altered. Suggested direct-booking description:

“Book a 30-minute Google Meet with Collaborative Construction, LLC to discuss your project scope, location, timing and next steps. Choosing a time confirms your appointment. This is an introductory conversation, not an on-site visit or a construction estimate. Please include a brief project description when booking.”

Do not launch direct-booking advertising until the old invitation-only description has been replaced and verified on the public event page.

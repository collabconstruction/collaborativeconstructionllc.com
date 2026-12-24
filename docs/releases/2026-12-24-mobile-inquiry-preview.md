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
  existing noninteractive guidance below the form in source order. Desktop stays
  unchanged. All existing homepage words and form controls are preserved.
- Retain the existing direct Calendly link. No website text, field labels or
  booking destination is rewritten.
- Remove the light-blue background behind the scrolling towns so the page
  background shows through. Keep the individual town pills and scrolling behavior.

At 390px width, the form starts about 722px below the contact section instead of
about 1,375px. Responsive checks at 320, 390 and 768px found no horizontal overflow;
the 1255px desktop contact layout remains unchanged. Browser checks verified all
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
side effect. No appointment has been booked and no inquiry has been submitted.

## Validation

- 193 JavaScript tests passed on an exact candidate snapshot in a space-free
  validation directory; 63 Python tests passed.
- In the original checkout, 14 existing tests fail because URL pathnames retain
  `%20` for the space in the folder name. Those unrelated tests were not changed.
- Build, release-build verification and Wrangler dry run passed. The dry run
  verifies packaging only and does not establish authenticated production state.
- Homepage word counts, form-control attributes and the direct booking link were
  compared with the baseline and remained identical.
- New regression checks cover submenu focus, sanitized campaign/referrer fields,
  consent and local-preview gating, consultation attribution, service-type
  forwarding and explicit visitor selection.

Production GA4 reporting, a controlled real inquiry's storage/inbox receipt and
the active Cloudflare version remain to be verified with the appropriate access
and test authorization. No production settings or bindings were changed.
The localhost preview shows the verification-unavailable fallback; it is for
layout/navigation review, not proof of live form delivery. No real inquiry was sent.

## Review and release

Review the local preview and draft PR. Follow `docs/DEPLOY-LIVE.md` for any later
release. Merge and deployment require owner approval for that specific release.
Use the prepared `_deploy` overlay, preserve all bindings and excluded assets,
and verify the active Worker version and changed live content after deployment.
Record the previous version for an owner-authorized rollback. A branch push or
draft PR is not a production deployment.

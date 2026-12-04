# MAZBOT product and usability audit

Baseline is commit `9ea8abf`. Chromium at 375 px was used to inspect the deployed Company workspace and the local Owner, Helper and Company journeys. The baseline unit suite passed all 45 tests.

| Classification | Screen or subsystem | Finding and permitted change |
| --- | --- | --- |
| Protected | Owner Home, Services, navigation, Store and Checkout, Monitoring, Cameras and 360 preview | Existing routes and functions are in place. Keep their layouts, illustrations and controls. |
| Protected | Helper documents, verification and reviews, Company registration, roster and company identity | The existing local records and role-specific screens work. Add contextual links where needed and keep the screen structures. |
| Functional fix required | Availability and Company counts | Company counts label helpers as booked for an entire day. Owner filtering and assignment check different subsets of date, hours and location constraints. Reuse the calendar and share the scheduling calculation. |
| Functional fix required | Requests and negotiation | Proposals repeat unchanged values and early start is available on confirmed bookings. Preserve the request view within Schedule, expose the next action, show differences and validate the scheduled start. |
| Functional fix required | Booking visibility and conversation | Company chat redirects to the dashboard. Helpers receive every raw booking in their client context, while UI filters protect most pages. Add centrally scoped visibility and separate operational conversations from the Owner–Helper thread. |
| Minor UX enhancement required | Helper Home, Earnings and Rates | The schedule card selects the first appointment only. Earnings omit weeks and transaction breakdowns. Rates lack multi-day leave and travel buffers. Preserve the existing cards and add targeted controls. |
| Minor UX enhancement required | Company Home, Requests and Assignment | Dashboard counts ignore the selected day, Requests stops at pre-confirmation stages and the assignment sheet offers little explanation or recovery when no candidate fits. Keep the existing page structures. |
| Minor UX enhancement required | Owner booking details and search | Existing matching filters lack explanations. Changes, service progress and time approvals belong in the existing booking detail. Preserve booking forms and the discovery layout. |
| New screen required | Active Service, Safety Center and Skill Passport | Existing screens provide fragments of these journeys. Link the focused experiences from the existing booking, support and profile entry points. |
| New screen required | Company capacity, performance, communication and issues | Dedicated screens are needed for operational data and actions. Reuse existing schedule, card, dialog, form and messaging styles. |
| Conditional | Recruitment, payouts, speech and monitoring | Helper recruitment remains out of scope under the existing approval boundary. The legacy Company jobs route exists separately. Transactions, evidence review, messaging and synchronization are browser-local. Speech may read information through an available device voice, with equivalent text controls. Panorama and camera infrastructure are unchanged. |

The UI uses the existing petrol `#002027`, mint `#addedb`, cream `#f3ebde` and peach `#f6905b`, Plus Jakarta Sans, the shared calendar, original art and the existing Motion and dialog primitives.

## Implemented changes

| Surface | Change |
| --- | --- |
| Helper Home and booking detail | The schedule card counts every appointment for the selected day. Requests provide a conflict notice and proposals show only changed terms. The existing booking card links to the service workspace. |
| Helper availability and schedule | Working windows support recurring or specific dates, multi-day leave, temporary pauses and travel buffers. Conflicts account for buffers. Editing availability preserves existing appointments. |
| Helper Earnings and profile | Earnings have weekly and monthly filters and a breakdown of recorded payments, equipment and refunds. Skill Passport shows completion by actual sections and links to existing verification, document and review screens. |
| Service workspace and Owner booking detail | Arrival, time-based start eligibility, actual elapsed time, selected booking tasks and explicit approval for extra time share the same booking. Completion still requires the homeowner’s confirmation. |
| Owner search and booking | Matching takes the selected date, time, rates and recorded area into account. The compare screen explains the filters. Owners can save household preferences and prefill a rebooking. |
| Company Home and Requests | Date-sensitive availability and scheduled-service counts, a collapsible attention list, and a pipeline with responsible parties. |
| Company Assignment and team detail | Eligible helpers are ranked by workload and experience while manual confirmation remains required. Capacity and homeowner messaging offer alternatives when a time is unavailable. Replacements can have a new date and retain recorded payment while requiring both signatures. |
| Company operations | Dedicated views for daily and weekly capacity, issues, booking-based messages and performance. Metrics are calculated from local booking, schedule and payment records. |
| Safety and communication | Booking-scoped operational conversations are separate from the Owner–Helper conversation. Safety Center provides booking-linked support, status and an explicit share action with a limited booking summary. |
| Recruitment | The existing Company jobs screen records an application decision separately from service bookings. The previously inactive Helper marketplace stays gated. |

## Verification artifacts

The final Node suite passed 49 tests and the Vite production build completed. The browser exercised new request creation, negotiation and rejection. It also exercised assignment, scoped messaging, both signatures, recorded payment, an early-start rejection, arrival, the checklist, time approval, issue resolution, completion, review and a rescheduled replacement with both signatures. The new workspaces were checked at 320, 375, 390 and 430 px. Matching baseline and final captures of Owner Home, Store and Monitoring were pixel-identical.

Chromium also verified that Safety Center announces loss of connection and clears the notice on reconnect. Keyboard navigation reached the back button and the support form submit button with reduced motion enabled. The Company dashboard retained its 375 px phone mockup in a 1440 px desktop viewport. The build reports Vite's bundle-size warning for chunks larger than 500 kB.

- [Before-and-after comparison of the approved layouts](qa/ux-expansion/comparison.jpg)
- [Service Workspace](qa/ux-expansion/service-workspace.png), [Skill Passport](qa/ux-expansion/skill-passport.png) and [Safety Center](qa/ux-expansion/safety-center.png)
- [Team Capacity](qa/ux-expansion/team-capacity.png), [Company Analytics](qa/ux-expansion/company-analytics.png), [Issue Management](qa/ux-expansion/company-issues.png) and [Company Messages](qa/ux-expansion/company-messages.png)
- [Owner helper comparison](qa/ux-expansion/compare-helpers.png) and [negotiation](qa/ux-expansion/after-negotiation.png)

## Production requirements

The app continues to use browser-local booking state and document storage. Cross-account synchronization, verified identities, actual payment processing, payouts, company permission administration, and a production support service require a backend. Device speech depends on availability of a matching voice. Arabic playback can read Arabic tasks or provide an Arabic schedule and task-count summary. Automatic recurring dispatch and recruitment activation are outside this release.

# MAZBOT Company workspace

## Design

The existing React app and the House Owner and House Helper screens set the visual system. The Company Home, My Helpers and Personal Information layouts follow the approved images in the ten-reference ZIP. The remaining references guided the form structure. The Figma file was consulted for the three personas and shared components.

The default Company team and Owner helper gallery use the six approved MAZBOT portraits in the supplied order. The sample schedule assigns existing demo appointments to those profiles while Seif remains the separate House Helper persona. Seif’s sample account uses a cropped stock photograph by Mohammed Hassan. [Photo source](https://www.pexels.com/photo/casual-portrait-of-a-stylish-young-man-29727776/) · [Pexels license](https://www.pexels.com/license/)

The Company screens reuse Plus Jakarta Sans, the petrol, cream, mint and peach tokens, the shared header, floating navigation, notification overlay, fields, dialogs, service illustrations and schedule components. The new team-and-clipboard illustration is `public/assets/company/team.png`. The profile photo panel reuses the existing House Helper profile illustration.

## Routes and flows

| Screen or flow | Route |
| --- | --- |
| Company Home | `/company/dashboard` |
| Team search, filters and roster | `/company/helpers` |
| Helper details, edit and verification | `/company/helpers/:id`, `/company/helpers/:id/edit`, `/company/helpers/:id/verification` |
| Registration, review and submission | `/company/helpers/new/:step` |
| Requests, details and assignment sheet | `/company/requests`, `/company/requests/:id` |
| Team schedule, status views and filters | `/company/bookings`, with the shared `/schedule` entry point |
| Agreements, service, issue handling and refund decisions | `/flow/bookings/:id` |
| Active services and service history | `/company/active`, `/company/completion` |
| Company account, information and business documents | `/account`, `/company/profile`, `/company/verification` |
| Scoped notifications | Shared header overlay |

Registration retains draft progress through reloads. Review links reopen the corresponding step and return to the summary. Verification, activation and publication are separate. An available helper can be assigned only if the service, location and time fit. The three personas read the same booking record. Changing the assigned helper after a replacement request retains the payment already recorded and reopens consent for both parties.

The five Company destinations are Home, Helpers, Bookings, Requests and Profile. Company notifications and shared booking routes are scoped to company-owned work. The legacy recruitment route stays available directly to the Company persona.

## Code

- Company screens and controls live in `src/pages/Company{Pages,Team,Registration,Bookings,Controls}.jsx` with styles in `src/styles/company.css`.
- Company records, drafts, verification, scoping and matching live in `src/data/companyWorkspace.js` and `src/data/companyRegistration.js`. Shared behavior changed in `bookingState.js`, `helperDashboard.js`, `schedule.js`, `roleAccess.js`, and `personaNotifications.js`.
- Integration touches `App.jsx`, `Navigation.jsx`, `TopBar.jsx`, `BrandVisual.jsx`, `HelperDashboardIcon.jsx`, `AccountProfile.jsx`, `FlowPages.jsx`, `SchedulePage.jsx`, `BookingForm.jsx`, `HelpersList.jsx`, and `HelperProfile.jsx`.
- Coverage is in `tests/company-workspace.test.mjs` and `tests/schedule.test.mjs`.

## Prototype behavior

Records and drafts use browser-local state. Identity and business files are stored in IndexedDB, and owner-facing profiles receive only the public profile data. Company helper approvals, payments and refunds are prototype decisions. Business verification can be submitted for review, with the status staying pending in this prototype. Hourly and daily rates are supported. Monthly service availability is available as a work preference, while monthly pricing remains disabled. The Company team profile offers an explicit switch into a helper’s workspace to test handoffs.

## Verification

- All 39 Node tests passed, including the shared lifecycle, monitoring, routing and schedule suites. The production build passed with Vite's existing dependency-directive and large-bundle warnings.
- Chromium covered registration validation, all six steps, refresh and draft recovery, roster search and filters, review edits, document preview using test files, verification and publication, assignment, helper acceptance, owner consent and simulated payment, company service start, issue resolution, completion and review. The remaining replacement and refund transitions were covered by the automated tests.
- The main Company layouts were checked at 320, 375, 390 and 430 px. The desktop viewport retained the phone mockup and indicators. Chromium also checked company information edits, business-document submission, notification deep links and out-of-scope routes.
- [Visual comparison](qa/company/visual-comparison.jpg) shows the existing Owner and Helper homes, the previous Company home and the revised Company layouts.
- [Dashboard](qa/company/01-company-home.png), [My Helpers](qa/company/02-my-helpers.png), [personal](qa/company/03-personal-information.png), [professional](qa/company/04-professional-information.png), [work](qa/company/05-work-details.png), [availability](qa/company/06-availability.png), [pricing](qa/company/07-pricing-location.png), [documents](qa/company/08-documents-verification.png) and [review](qa/company/09-review-profile.png).
- [Helper details](qa/company/11-helper-details.png), [requests](qa/company/13-booking-requests.png), [assignment](qa/company/15-assign-helper.png), [schedule](qa/company/16-company-schedule.png), [active services](qa/company/17-active-services.png), [history](qa/company/18-service-history.png), [profile](qa/company/19-company-profile.png) and [notifications](qa/company/20-company-notifications.png).
- [Active booking](qa/company/21-active-booking-detail.png), [issue handling](qa/company/22-service-issue.png), [completed booking](qa/company/23-completed-booking.png), [business verification](qa/company/24-company-verification.png) and [publication confirmation](qa/company/25-publication-confirmation.png).

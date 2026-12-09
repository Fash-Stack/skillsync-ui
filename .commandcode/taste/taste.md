# Taste

- Builds the real production app, not a demo: no mock data or fake/test controls in app code. Derive the exact API contract (routes, request/response shapes, error codes, and business rules) from the actual backend source; never modify backend files, invent endpoints, or assume API shapes. Confidence: 0.95
- Ask for explicit approval before adding any new library or dependency. Confidence: 0.95
- Work incrementally and communicate in checkpoints: build one screen at a time, then stop and report what was built and what was deliberately skipped before continuing. Confidence: 0.9
- The server is the authority on authorization: the UI only hides actions the current user cannot perform (it does not enforce permissions itself), and when a request is refused it must surface the server's error message to the user, including 401/403 handling. Confidence: 0.9
- Frontend quality bar for every screen: reuse existing design tokens and components to match the established design; handle loading, empty, error, success, offline/no-network, 401, and 403 states; support responsive layout from 320 px to desktop, keyboard navigation, and clearly visible focus; and add tests. Confidence: 0.85

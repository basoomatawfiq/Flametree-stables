# Flame Tree Stables — Official Digital Experience

A complete, responsive, Firestore-backed luxury equestrian website for **Flame Tree Stables**, located in Kijabijo Village, off Gayaza Road, Wakiso District, Uganda.

## Overview & Pages
- **Home (`/`)**: Full-screen woodland hero with subtle Three.js backlit dust-mote atmosphere, GSAP scroll parallax, experiences showcase, heritage timeline, horse preview, countryside setting, and booking CTA.
- **About Us (`/about`)**: Editorial heritage story covering Miranda Bowser’s founding (c. 2009–2010), ~20-acre woodland setting, philosophy, and timeline.
- **Our Horses (`/horses`)**: Searchable and filterable directory of horse profiles managed via the Admin Portal. No fake names or attributes are fabricated.
- **Riding Experiences (`/experiences`)**: Master-detail experience showcase with preparation requirements and riding safety guidance.
- **Riding Lessons (`/lessons`)**: Beginner through advanced, private, group, and youth instruction overview (prices/certifications shared only on enquiry).
- **Events & Activities (`/events`)**: Historical archive of **The Equator Event** and TBC upcoming schedule notice.
- **Gallery (`/gallery`)**: Filterable gallery with keyboard-accessible full-screen lightbox and transparent placeholder status markers.
- **Journal (`/journal`)**: SEO-ready article archive for approved equestrian guides.
- **Contact (`/contact`)**: Google Maps embed for Kijabijo/Gayaza Road, WhatsApp quick links, provisional phone indicator, and Firestore-backed message form.
- **Legal (`/privacy`, `/terms`)**: Privacy policy and riding risk/safety disclaimer.
- **Admin Portal (`/admin`)**: Google-authenticated dashboard for managing booking enquiries (with status updates, internal notes & CSV export), contact messages, horse profiles, experiences, lessons, events, gallery replacement, testimonials, SEO settings, authorized admins, and audit logs.

## Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, GSAP ScrollTrigger, Three.js (with automatic software-WebGL & reduced-motion fallback), Lucide icons, React Hook Form + Zod.
- **Backend & Security**: Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened security rules (`firestore.rules`) and schema blueprint (`firebase-blueprint.json`).

## Local Development
```bash
npm install
npm run dev
```
The app runs on `http://localhost:3000`.

## Build for Production
```bash
npm run build
npm run preview
```

## Database & Security Setup
- Database configuration is loaded from `firebase-applet-config.json`.
- Deploy security rules after any modification: `firebase deploy --only firestore:rules`.
- Review `firebase-blueprint.json` and `security_spec.md` for collection schemas and security invariants.
- **First-Time Admin Bootstrap**: Navigate to `/admin` and sign in with the verified owner Google account. Click **Initialize Database Content** inside the Overview tab once to seed the initial editable records into Firestore. Additional team members can be granted access by Firebase Auth UID under **Users & Log**.

## Environment Variables
Copy `.env.example` to `.env` for local overrides. Never commit API keys, secrets, or service account credentials to source control.

## Content & Asset Maintenance Checklist
All temporary imagery is explicitly documented in `src/data/assetManifest.ts` and displayed inside the Admin Portal Overview tab. Replace placeholder entries under **Admin → Gallery** and **Admin → Horses** with genuine Flame Tree Stables photography as files are approved. Verify provisional contact details (`+256 757 700 699`) and check **Confirm phone / WhatsApp number is verified** under **Admin → Settings & SEO**.

## GitHub Pages Deployment
- The `Deploy GitHub Pages` workflow builds the Vite site and publishes its output to the `gh-pages` branch on pushes to `main`. It can also be started manually from the Actions tab.
- In **Settings → Pages**, choose **Deploy from a branch**, select `gh-pages` and `/(root)`.
- The site is served at `https://basoomatawfiq.github.io/Flametree-stables/`; client-side routes are supported by the included Pages fallback.
- GitHub Pages only hosts static files. The Express API in `server.ts` is not deployed by this workflow, so booking/contact submissions and the API-backed admin portal need a separate backend host to work.
- Add the production domain to **Firebase Authentication → Authorized domains** if Google sign-in is used.
- Periodically audit and harden `firestore.rules` before sharing broadly.

## Other Hosting Options
For a deployment that includes the Express API, deploy the server to a Node.js host or Cloud Run, and configure the frontend and API together. For a static-only deployment on another host, build with `npm run build` and deploy `dist/` with an SPA rewrite to `index.html`.

## Testing Report (Build Checklist)
- TypeScript check & production bundle verified with `npm run lint` and `npm run build`.
- Public navigation, drawer menu, booking form validation, contact form validation, gallery lightbox, horse filters, Three.js WebGL fallback, and Admin Portal routes wired cleanly.
- Notice: Transactional email acknowledgements (e.g., Resend) are not active until credentials and a server route are configured by the site owner.

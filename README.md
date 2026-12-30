# Savvy Dental Portal

A demo portal for reviewing patients' dental photos, 3D scans (STL) and X-rays.

**Demo only: sample data, not for clinical use.** Never commit real patient data or secrets.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. For a client meeting use `npm run build && npm start`, which is much faster than `npm run dev`.

Run the checks with `npm test`.

## Structure

| Folder | Purpose |
|---|---|
| `app/login` | Demo sign-in. It protects nothing, so add real sign-in before any real data |
| `app/(portal)/dashboard` | Patients who need attention |
| `app/(portal)/appointments` | Day, week and month diary, booking and details side panels |
| `app/(portal)/xrays` | X-ray viewer |
| `app/(portal)/patients` | Patient list, adding a patient, and record: photos, 3D model, X-rays, tooth chart |
| `app/(portal)/review` | Scan review: compare, mark, upload, photo to 3D, decide |
| `app/scan` | Patient's phone page for sending photos |
| `components` | Shared interface parts |
| `lib` | Shared logic |
| `data` | Made-up patients, contact details and appointments |
| `scripts/build-teeth.mjs` | Prepares the 3D teeth model from the BodyParts3D files |
| `scripts/save-samples.mjs` | Redraws the sample pictures, with `app/bake` (development only) |
| `public/models` | 3D teeth model and its licence (CC BY-SA 2.1 JP, credit required) |
| `public/images` | Photos used in the interface, with credits |
| `public/samples` | Computer-drawn sample photos, X-rays and tooth pictures |

## Branches

- `main`: stable version
- `rajan`: Rajan's working branch

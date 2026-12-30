# Savvy Dental Portal

A demo portal for reviewing patients' dental photos, 3D scans (STL) and X-rays.

**Demo only: sample data, not for clinical use.** Never commit real patient data or secrets.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Run the checks with `npm test`.

## Structure

| Folder | Purpose |
|---|---|
| `app/login` | Demo sign-in. It protects nothing, so add real sign-in before any real data |
| `app/(portal)/dashboard` | Patients who need attention |
| `app/(portal)/appointments` | Day diary, appointment details, drag to move |
| `app/(portal)/xrays` | X-ray viewer |
| `app/(portal)/patients` | Patient list and record: photos, 3D model, X-rays, tooth chart |
| `app/(portal)/review` | Scan review: compare, mark, upload, photo to 3D, decide |
| `app/scan` | Patient's phone page for sending photos |
| `components` | Shared interface parts |
| `lib` | Shared logic |
| `data` | Made-up patients, contact details and appointments |
| `scripts/build-teeth.mjs` | Prepares the 3D teeth model from the BodyParts3D files |
| `public/models` | 3D teeth model and its licence (CC BY-SA 2.1 JP, credit required) |
| `public/images` | Photos used in the interface, with credits |
| `public/samples` | Sample photos, STL files and X-rays we have permission to use |

## Branches

- `main`: stable version
- `rajan`: Rajan's working branch

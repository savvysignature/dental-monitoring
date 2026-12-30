# Dental Monitoring Demo

A demo portal for reviewing patients' dental photos, 3D scans (STL) and X-rays.

**Demo only: sample data, not for clinical use.** Never commit real patient data or secrets.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Structure

| Folder | Purpose |
|---|---|
| `app/dashboard` | Patients who need attention |
| `app/patients` | Patient list and record: photos, 3D model, X-rays, tooth chart |
| `app/review` | Scan review |
| `app/scan` | Patient's phone page for sending photos |
| `components` | Shared interface parts |
| `lib` | Shared logic |
| `data` | Made-up sample patients |
| `public/samples` | Sample photos, STL files and X-rays we have permission to use |

## Branches

- `main`: stable version
- `rajan`: Rajan's working branch

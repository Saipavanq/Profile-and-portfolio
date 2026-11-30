# Sai Pavan — Minimal Portfolio

A single-page, no-build static portfolio deployed to **S3 + CloudFront**. It uses a calm paper-and-charcoal palette with muted teal/slate accents, subtle motion and live data. It shows skills, a downloadable résumé, a live feed of GitHub repositories, hackathon/certification highlights and contact details.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | All styling and animations |
| `script.js` | Interactions, GitHub feed, particle background |
| `data.js` | **Edit this** — name, contact details, skills, projects, timeline |
| `assets/resume.pdf` | Résumé generated from your attached DOCX |
| `assets/resume-source.docx` | Original editable résumé source |
| `deploy.ps1` | AWS S3 + CloudFront deployment script |

## Run locally

```powershell
python -m http.server 8000
```

Open <http://localhost:8000>. A plain `file://` open will block the GitHub feed because of browser CORS, so use the local server.

## Customise

1. Open `data.js` and update anything you like — contact details, role labels, skills, stats, timeline and curated projects.
2. To change the résumé: replace `assets/resume-source.docx`, export it to `assets/resume.pdf`, and redeploy.
3. The project grid calls the public GitHub API for `@Saipavanq`. If the API is rate-limited or offline, the curated `projects` array in `data.js` is shown instead, so the site never looks broken.

## Deploy to AWS

Prerequisites: AWS CLI v2 installed and credentials configured (`aws configure`), plus an S3 bucket name that is globally unique.

First deployment (creates bucket, Origin Access Control and CloudFront distribution):

```powershell
.\deploy.ps1 -BucketName "saipavan-portfolio-2026" -Region "ap-south-1" -Profile "default"
```

The script prints the Distribution ID. Use it for every later update:

```powershell
.\deploy.ps1 -BucketName "saipavan-portfolio-2026" -Region "ap-south-1" -DistributionId "EXXXXXXXXXXXXX" -Profile "default"
```

What the script does:

- creates a private S3 bucket (or reuses it) with versioning and all public access blocked
- creates a CloudFront Origin Access Control and grants it read-only bucket access
- creates a CloudFront distribution with HTTPS redirect, compression and SPA-style error pages
- syncs files, sets cache headers (`index.html` never cached, assets cached for a day)
- invalidates the CloudFront cache so changes appear immediately

CloudFront's default certificate gives you a `https://dxxxxx.cloudfront.net` URL. To use a custom domain, add an ACM certificate in `us-east-1` and attach it to the distribution under **General → Viewer Certificate**.

## Notes

- The contact form opens the visitor's email app with a pre-filled message — no backend, no data storage, no spam risk.
- Motion respects `prefers-reduced-motion`; the particle canvas and cursor effects turn off automatically on reduced-motion devices and touch screens.
- Google Fonts are loaded from a CDN with system-font fallbacks.

# GeoStat Institute of Skills

Website for **GeoStat Institute of Skills** — Educational Service & Skill Development, built as a fast, zero-build static site ready for **GitHub Pages**.

## Pages (6 Tabs)

- **Home** (`index.html`) — Hero section, Upcoming Live Batches (UGC NET Paper 1 & 2, QGIS, ArcGIS, SPSS, Excel), quick registration form drawer, and key features.
- **Workshop** (`workshop.html`) — Hands-on workshops with interactive category filters (GIS & Remote Sensing, Statistical & Data Skills).
- **Courses** (`courses.html`) — NTA UGC NET Paper I and Paper II (Geography) courses with interactive filters and enrollment links.
- **Resources** (`resources.html`) — Free NTA NET Paper 1 Unit I (Teaching Aptitude) mock test with classroom illustration.
- **Blogs** (`blogs.html`) — Full guide on *Application of t-Test: One-Sample, Two Independent Samples & Two Related Samples* with references.
- **Contact** (`contact.html`) — Official email desk (`geostat.skills@gmail.com`), session timings, interactive FAQ accordion, and embedded Google Form.

## Project Structure

```text
.
├── index.html
├── workshop.html
├── courses.html
├── resources.html
├── blogs.html
├── contact.html
├── .nojekyll
├── assets/
│   ├── css/style.css
│   ├── js/main.js
│   └── img/logo.svg
└── README.md
```

## How to Publish on GitHub Pages

1. **Create a GitHub repository** (for example, `geostat-institute-of-skills` or `<your-username>.github.io`).
2. **Push these files to the `main` branch**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: GeoStat Institute of Skills website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
   *(Alternatively, you can upload all files and the `assets` folder directly via GitHub's **Add file → Upload files** button.)*
3. **Enable GitHub Pages**:
   - Open your repository on GitHub.
   - Go to **Settings → Pages**.
   - Under **Build and deployment → Source**, choose **Deploy from a branch**.
   - Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Wait ~1–2 minutes. Your live site will be available at:
   `https://<your-username>.github.io/<repo-name>/`
   (or `https://<your-username>.github.io/` if you named the repo `<your-username>.github.io`).

## Updating Content

- All styles and brand colors live in `assets/css/style.css`.
- Navigation, filters, FAQ accordion, and demo drawer logic live in `assets/js/main.js`.
- All enrollment, quiz, and contact links point directly to your existing Google Forms.

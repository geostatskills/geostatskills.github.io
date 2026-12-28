// GeoStat Institute of Skills - IMD Gridded Rainfall & Temperature CSV Generator
// Uses Python's official `imdlib` library under the hood to fetch real IMD Pune data.

document.addEventListener('DOMContentLoaded', () => {
  const tool = document.getElementById('imd-downloader');
  if (!tool) return;

  const PRESETS = {
    custom: null,
    west_bengal: { minLat: 21.5, maxLat: 27.3, minLon: 85.8, maxLon: 89.9, lat: 22.57, lon: 88.36 },
    darjeeling: { minLat: 26.4, maxLat: 27.3, minLon: 87.9, maxLon: 88.9, lat: 27.04, lon: 88.26 },
    igp: { minLat: 24.5, maxLat: 30.5, minLon: 75.5, maxLon: 88.5, lat: 25.59, lon: 85.14 },
    assam: { minLat: 24.1, maxLat: 28.0, minLon: 89.7, maxLon: 96.0, lat: 26.14, lon: 91.74 },
    kerala: { minLat: 8.2, maxLat: 12.8, minLon: 74.8, maxLon: 77.5, lat: 10.85, lon: 76.27 },
    india: { minLat: 6.5, maxLat: 38.5, minLon: 66.5, maxLon: 100.0, lat: 22.57, lon: 88.36 },
  };

  const VAR_META = {
    rain: { label: 'Rainfall', unit: 'mm/day', res: '0.25° × 0.25°', minYear: 1901 },
    tmax: { label: 'Max Temperature (Tmax)', unit: '°C', res: '1° × 1°', minYear: 1951 },
    tmin: { label: 'Min Temperature (Tmin)', unit: '°C', res: '1° × 1°', minYear: 1951 },
  };

  const varInputs = tool.querySelectorAll('input[name="imd-var"]');
  const varLabels = tool.querySelectorAll('.imd-var-option');
  const startYearEl = document.getElementById('imd-start-year');
  const endYearEl = document.getElementById('imd-end-year');
  const presetEl = document.getElementById('imd-preset');
  const modeBtns = tool.querySelectorAll('[data-imd-mode]');
  const pointFields = document.getElementById('imd-point-fields');
  const boxFields = document.getElementById('imd-box-fields');
  const latEl = document.getElementById('imd-lat');
  const lonEl = document.getElementById('imd-lon');
  const minLatEl = document.getElementById('imd-min-lat');
  const maxLatEl = document.getElementById('imd-max-lat');
  const minLonEl = document.getElementById('imd-min-lon');
  const maxLonEl = document.getElementById('imd-max-lon');
  const summaryEl = document.getElementById('imd-summary');
  const errorEl = document.getElementById('imd-error');
  const codeEl = document.getElementById('imd-code-preview');
  const copyBtn = document.getElementById('imd-copy-btn');
  const downloadPyBtn = document.getElementById('imd-download-py');
  const downloadIpynbBtn = document.getElementById('imd-download-ipynb');

  let mode = 'box';

  const getSelectedVar = () => {
    const checked = tool.querySelector('input[name="imd-var"]:checked');
    return checked ? checked.value : 'rain';
  };

  const validate = () => {
    const v = getSelectedVar();
    const meta = VAR_META[v];
    const sy = parseInt(startYearEl.value, 10);
    const ey = parseInt(endYearEl.value, 10);
    const maxYear = new Date().getFullYear();

    if (Number.isNaN(sy) || Number.isNaN(ey)) return 'Please enter valid start and end years.';
    if (sy < meta.minYear || ey > maxYear) {
      return `For ${meta.label}, please choose years between ${meta.minYear} and ${maxYear}.`;
    }
    if (ey < sy) return 'End Year must be greater than or equal to Start Year.';

    if (mode === 'point') {
      const lat = parseFloat(latEl.value);
      const lon = parseFloat(lonEl.value);
      if (Number.isNaN(lat) || Number.isNaN(lon)) return 'Please enter valid Latitude and Longitude values.';
      if (lat < 6.5 || lat > 38.5 || lon < 66.5 || lon > 100.0) {
        return 'IMD India grid covers Lat 6.5°–38.5° N and Lon 66.5°–100.0° E.';
      }
    } else {
      const minLat = parseFloat(minLatEl.value);
      const maxLat = parseFloat(maxLatEl.value);
      const minLon = parseFloat(minLonEl.value);
      const maxLon = parseFloat(maxLonEl.value);
      if ([minLat, maxLat, minLon, maxLon].some(Number.isNaN)) {
        return 'Please enter valid bounding-box coordinates.';
      }
      if (minLat >= maxLat || minLon >= maxLon) {
        return 'Min Lat/Lon must be smaller than Max Lat/Lon.';
      }
      if (minLat < 6.5 || maxLat > 38.5 || minLon < 66.5 || maxLon > 100.0) {
        return 'IMD India grid covers Lat 6.5°–38.5° N and Lon 66.5°–100.0° E.';
      }
    }
    return '';
  };

  const buildPythonCode = () => {
    const v = getSelectedVar();
    const meta = VAR_META[v];
    const sy = parseInt(startYearEl.value, 10) || 2020;
    const ey = parseInt(endYearEl.value, 10) || 2023;
    const outFile = `imd_${v}_${sy}_${ey}.csv`;

    const extractionBlock =
      mode === 'point'
        ? `# Extract nearest grid point across all selected years as wide column (e.g., ${v}_22.5_88.0)
def fmt_coord(val):
    s = f"{float(val):.2f}".rstrip("0")
    return s + "0" if s.endswith(".") else s

target_lat = ${parseFloat(latEl.value) || 22.57}
target_lon = ${parseFloat(lonEl.value) || 88.36}

point_ds = ds.sel(lat=target_lat, lon=target_lon, method="nearest")
actual_lat = float(point_ds["lat"].values)
actual_lon = float(point_ds["lon"].values)
col_name = f"${v}_{fmt_coord(actual_lat)}_{fmt_coord(actual_lon)}"
df = point_ds.to_dataframe().reset_index()[["time", "${v}"]].rename(columns={"${v}": col_name})`
        : `# Extract all grid points in bounding box as wide columns (e.g., ${v}_23.3_88.0)
def fmt_coord(val):
    s = f"{float(val):.2f}".rstrip("0")
    return s + "0" if s.endswith(".") else s

min_lat, max_lat = ${parseFloat(minLatEl.value) || 21.5}, ${parseFloat(maxLatEl.value) || 27.3}
min_lon, max_lon = ${parseFloat(minLonEl.value) || 85.8}, ${parseFloat(maxLonEl.value) || 89.9}

sub_ds = ds.sel(lat=slice(min_lat, max_lat), lon=slice(min_lon, max_lon))
raw_df = sub_ds.to_dataframe().reset_index().dropna(subset=["${v}"])
raw_df["col_name"] = [
    f"${v}_{fmt_coord(la)}_{fmt_coord(lo)}"
    for la, lo in zip(raw_df["lat"], raw_df["lon"])
]
df = raw_df.pivot(index="time", columns="col_name", values="${v}").sort_index().reset_index()
df.columns.name = None`;

    return `"""
IMD Gridded Data Downloader -> CSV (Generated by GeoStat Institute of Skills)
Variable : ${meta.label} (${meta.res}, ${meta.unit})
Years    : ${sy} to ${ey}
Install  : pip install imdlib pandas numpy xarray
"""

import imdlib as imd
import pandas as pd

# 1. Parameters
start_yr = ${sy}
end_yr   = ${ey}
variable = "${v}"  # 'rain', 'tmax', or 'tmin'
file_dir = "imd_raw_data"
out_csv  = "${outFile}"

# 2. Download real IMD gridded binary data (.grd) and convert to xarray Dataset
print(f"Downloading IMD {variable} data ({start_yr}-{end_yr})...")
data = imd.get_data(variable, start_yr, end_yr, fn_format="yearwise", file_dir=file_dir)
ds = data.get_xarray()

# Replace IMD missing value sentinel (-999) with NaN
ds = ds.where(ds[variable] != -999)

# 3. ${mode === 'point' ? 'Single point extraction' : 'Bounding-box extraction'}
${extractionBlock}

# 4. Save clean CSV file
df.to_csv(out_csv, index=False)
print(f"Saved {len(df):,} rows to {out_csv}")
print(df.head())
`;
  };

  const buildColabNotebook = () => {
    const code = buildPythonCode();
    const sy = parseInt(startYearEl.value, 10) || 2020;
    const ey = parseInt(endYearEl.value, 10) || 2023;
    const v = getSelectedVar();
    const outFile = `imd_${v}_${sy}_${ey}.csv`;

    const nb = {
      nbformat: 4,
      nbformat_minor: 0,
      metadata: {
        colab: { name: `GeoStat_IMD_${v}_${sy}_${ey}.ipynb`, provenance: [] },
        kernelspec: { name: 'python3', display_name: 'Python 3' },
        language_info: { name: 'python' },
      },
      cells: [
        {
          cell_type: 'markdown',
          metadata: {},
          source: [
            '# IMD Gridded Data Downloader (.csv)\n',
            'Generated by **GeoStat Institute of Skills** (`https://geostatskills.github.io/resources.html`).\n',
            '\n',
            'Click **Runtime → Run all** to download your real IMD gridded data and save the `.csv` directly to your device.',
          ],
        },
        {
          cell_type: 'code',
          metadata: {},
          execution_count: null,
          outputs: [],
          source: ['!pip install -q imdlib xarray pandas numpy\n'],
        },
        {
          cell_type: 'code',
          metadata: {},
          execution_count: null,
          outputs: [],
          source: code.split('\n').map((l, i, arr) => (i < arr.length - 1 ? `${l}\n` : l)),
        },
        {
          cell_type: 'code',
          metadata: {},
          execution_count: null,
          outputs: [],
          source: [
            'from google.colab import files\n',
            `files.download("${outFile}")\n`,
          ],
        },
      ],
    };
    return JSON.stringify(nb, null, 2);
  };

  const triggerDownload = (filename, content, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const updateUI = () => {
    const v = getSelectedVar();
    const meta = VAR_META[v];
    varLabels.forEach((lbl) => {
      lbl.classList.toggle('active', lbl.querySelector('input').value === v);
    });

    const err = validate();
    errorEl.textContent = err;

    const sy = parseInt(startYearEl.value, 10) || 2020;
    const ey = parseInt(endYearEl.value, 10) || 2023;
    const years = Math.max(1, ey - sy + 1);
    const locSummary =
      mode === 'point'
        ? `Point (${latEl.value}°N, ${lonEl.value}°E)`
        : `Box (${minLatEl.value}–${maxLatEl.value}°N, ${minLonEl.value}–${maxLonEl.value}°E)`;

    summaryEl.innerHTML = `
      <span><strong>Selected:</strong> ${meta.label} (${meta.res}) · ${sy}–${ey} (${years} yr${years > 1 ? 's' : ''})</span>
      <span><strong>Area:</strong> ${locSummary}</span>
      <span><strong>Output:</strong> <code>imd_${v}_${sy}_${ey}.csv</code></span>
    `;

    codeEl.textContent = buildPythonCode();

    downloadPyBtn.disabled = Boolean(err);
    downloadIpynbBtn.disabled = Boolean(err);
    copyBtn.disabled = Boolean(err);
  };

  varInputs.forEach((inp) => inp.addEventListener('change', () => {
    const meta = VAR_META[getSelectedVar()];
    if (parseInt(startYearEl.value, 10) < meta.minYear) {
      startYearEl.value = meta.minYear;
    }
    updateUI();
  }));

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.getAttribute('data-imd-mode');
      modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
      pointFields.hidden = mode !== 'point';
      boxFields.hidden = mode !== 'box';
      updateUI();
    });
  });

  presetEl.addEventListener('change', () => {
    const p = PRESETS[presetEl.value];
    if (!p) return;
    minLatEl.value = p.minLat;
    maxLatEl.value = p.maxLat;
    minLonEl.value = p.minLon;
    maxLonEl.value = p.maxLon;
    latEl.value = p.lat;
    lonEl.value = p.lon;
    updateUI();
  });

  [startYearEl, endYearEl, latEl, lonEl, minLatEl, maxLatEl, minLonEl, maxLonEl].forEach((el) => {
    el.addEventListener('input', () => {
      if (el !== startYearEl && el !== endYearEl) presetEl.value = 'custom';
      updateUI();
    });
  });

  downloadPyBtn.addEventListener('click', () => {
    if (validate()) return;
    const v = getSelectedVar();
    triggerDownload(`download_imd_${v}_${startYearEl.value}_${endYearEl.value}.py`, buildPythonCode(), 'text/x-python;charset=utf-8');
  });

  downloadIpynbBtn.addEventListener('click', () => {
    if (validate()) return;
    const v = getSelectedVar();
    triggerDownload(`GeoStat_IMD_${v}_${startYearEl.value}_${endYearEl.value}.ipynb`, buildColabNotebook(), 'application/json;charset=utf-8');
  });

  copyBtn.addEventListener('click', () => {
    if (validate()) return;
    const code = buildPythonCode();
    const done = () => {
      const orig = copyBtn.textContent;
      copyBtn.textContent = 'Copied Python Code!';
      setTimeout(() => (copyBtn.textContent = orig), 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(() => window.prompt('Copy Python code:', code));
    } else {
      window.prompt('Copy Python code:', code);
    }
  });

  updateUI();
});

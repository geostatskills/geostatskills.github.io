"""
GeoStat Institute of Skills - IMD Gridded Rainfall & Temperature CSV Downloader
Standalone Windows Desktop App (compiled with PyInstaller)

Features:
- Select single variable: Rainfall (rain, 0.25°), Tmax (1°), or Tmin (1°)
- Multi-year range (Start Year -> End Year) with automatic validation
- Single Point (Lat, Lon) OR Area Bounding Box (Min/Max Lat & Lon)
- Quick region presets (West Bengal, Darjeeling, IGP, Assam, Kerala, All India)
- Background download thread (UI never freezes) + live status log
- Saves clean .csv directly to your chosen folder (missing -999 -> NaN)
"""

import os
import sys
import threading
import datetime
import tkinter as tk
from tkinter import ttk, filedialog, messagebox

# Brand palette matching GeoStat Institute of Skills
BLUE = "#003B9E"
BLUE_DARK = "#08286B"
PURPLE = "#8A1CA6"
BG = "#F6F8FC"
CARD = "#FFFFFF"
SOFT = "#EBF0FA"
TEXT = "#141D2E"
MUTED = "#4A566B"
BORDER = "#D4DDF0"

PRESETS = {
    "West Bengal": (21.5, 27.3, 85.8, 89.9, 22.5726, 88.3639),
    "Darjeeling & Eastern Himalaya": (26.4, 27.3, 87.9, 88.9, 27.0410, 88.2663),
    "Indo-Gangetic Plain": (24.5, 30.5, 75.5, 88.5, 25.5941, 85.1376),
    "Assam": (24.1, 28.0, 89.7, 96.0, 26.1445, 91.7362),
    "Kerala": (8.2, 12.8, 74.8, 77.5, 10.8505, 76.2711),
    "All India": (6.5, 38.5, 66.5, 100.0, 22.5726, 88.3639),
    "Custom": None,
}

VAR_META = {
    "rain": {"label": "Rainfall (0.25° × 0.25°)", "unit": "mm_per_day", "min_year": 1901},
    "tmax": {"label": "Max Temp - Tmax (1° × 1°)", "unit": "C", "min_year": 1951},
    "tmin": {"label": "Min Temp - Tmin (1° × 1°)", "unit": "C", "min_year": 1951},
}


class GeoStatIMDApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("GeoStat IMD Gridded Data Downloader (.csv)")
        self.geometry("760x690")
        self.minsize(680, 620)
        self.configure(bg=BG)

        self.var_choice = tk.StringVar(value="rain")
        self.mode_choice = tk.StringVar(value="box")
        self.preset_choice = tk.StringVar(value="West Bengal")

        cur_year = datetime.date.today().year
        self.start_year = tk.StringVar(value=str(max(1951, cur_year - 3)))
        self.end_year = tk.StringVar(value=str(cur_year - 1))

        self.min_lat = tk.StringVar(value="21.5")
        self.max_lat = tk.StringVar(value="27.3")
        self.min_lon = tk.StringVar(value="85.8")
        self.max_lon = tk.StringVar(value="89.9")

        self.pt_lat = tk.StringVar(value="22.5726")
        self.pt_lon = tk.StringVar(value="88.3639")

        default_out = os.path.join(os.path.expanduser("~"), "Downloads")
        if not os.path.isdir(default_out):
            default_out = os.path.expanduser("~")
        self.save_dir = tk.StringVar(value=default_out)
        self.keep_raw = tk.BooleanVar(value=False)

        self.downloading = False
        self.last_output_csv = None

        self._setup_styles()
        self._build_ui()

    def _setup_styles(self):
        style = ttk.Style(self)
        try:
            style.theme_use("clam")
        except tk.TclError:
            pass

        style.configure("TFrame", background=BG)
        style.configure("Card.TFrame", background=CARD)
        style.configure("TLabel", background=CARD, foreground=TEXT, font=("Segoe UI", 9))
        style.configure("Muted.TLabel", background=CARD, foreground=MUTED, font=("Segoe UI", 8))
        style.configure("Section.TLabel", background=CARD, foreground=PURPLE, font=("Segoe UI", 9, "bold"))
        style.configure("TRadiobutton", background=CARD, foreground=TEXT, font=("Segoe UI", 9, "bold"))
        style.configure("TCheckbutton", background=CARD, foreground=MUTED, font=("Segoe UI", 9))
        style.configure(
            "Primary.TButton",
            background=PURPLE,
            foreground="#FFFFFF",
            font=("Segoe UI", 10, "bold"),
            padding=(16, 9),
            borderwidth=0,
        )
        style.map(
            "Primary.TButton",
            background=[("active", "#73148C"), ("disabled", "#B7A6C4")],
        )
        style.configure(
            "Secondary.TButton",
            background=SOFT,
            foreground=BLUE,
            font=("Segoe UI", 9, "bold"),
            padding=(10, 6),
        )
        style.configure(
            "Horizontal.TProgressbar",
            troughcolor=SOFT,
            background=BLUE,
            bordercolor=BORDER,
            thickness=10,
        )

    def _build_ui(self):
        # Header banner
        header = tk.Frame(self, bg=BLUE, height=82)
        header.pack(fill="x")
        header.pack_propagate(False)

        accent = tk.Frame(self, bg=PURPLE, height=4)
        accent.pack(fill="x")

        tk.Label(
            header,
            text="GeoStat Institute of Skills",
            bg=BLUE,
            fg="#E5BBF5",
            font=("Segoe UI", 9, "bold"),
        ).pack(anchor="w", padx=22, pady=(14, 0))
        tk.Label(
            header,
            text="IMD Gridded Rainfall & Temperature CSV Downloader",
            bg=BLUE,
            fg="#FFFFFF",
            font=("Segoe UI", 14, "bold"),
        ).pack(anchor="w", padx=22, pady=(2, 0))

        body = tk.Frame(self, bg=BG, padx=18, pady=14)
        body.pack(fill="both", expand=True)

        # Card 1: Variable & Year Range
        c1 = tk.Frame(body, bg=CARD, highlightbackground=BORDER, highlightthickness=1, padx=16, pady=12)
        c1.pack(fill="x", pady=(0, 10))

        ttk.Label(c1, text="1. SELECT VARIABLE (ONE AT A TIME) & YEAR RANGE", style="Section.TLabel").pack(anchor="w", pady=(0, 8))

        var_row = tk.Frame(c1, bg=CARD)
        var_row.pack(fill="x", pady=(0, 10))
        for key, info in VAR_META.items():
            rb = ttk.Radiobutton(
                var_row,
                text=f"{info['label']}  [{info['min_year']}+]",
                variable=self.var_choice,
                value=key,
            )
            rb.pack(side="left", padx=(0, 18))

        yr_row = tk.Frame(c1, bg=CARD)
        yr_row.pack(fill="x")

        tk.Label(yr_row, text="Start Year:", bg=CARD, fg=BLUE, font=("Segoe UI", 9, "bold")).pack(side="left")
        ttk.Entry(yr_row, textvariable=self.start_year, width=9).pack(side="left", padx=(6, 18))

        tk.Label(yr_row, text="End Year:", bg=CARD, fg=BLUE, font=("Segoe UI", 9, "bold")).pack(side="left")
        ttk.Entry(yr_row, textvariable=self.end_year, width=9).pack(side="left", padx=(6, 22))

        tk.Label(yr_row, text="Preset Region:", bg=CARD, fg=BLUE, font=("Segoe UI", 9, "bold")).pack(side="left")
        preset_cb = ttk.Combobox(
            yr_row,
            textvariable=self.preset_choice,
            values=list(PRESETS.keys()),
            state="readonly",
            width=26,
        )
        preset_cb.pack(side="left", padx=(6, 0))
        preset_cb.bind("<<ComboboxSelected>>", self._apply_preset)

        # Card 2: Lat / Lon
        c2 = tk.Frame(body, bg=CARD, highlightbackground=BORDER, highlightthickness=1, padx=16, pady=12)
        c2.pack(fill="x", pady=(0, 10))

        top_c2 = tk.Frame(c2, bg=CARD)
        top_c2.pack(fill="x", pady=(0, 8))
        ttk.Label(top_c2, text="2. LATITUDE & LONGITUDE (INDIA GRID: 6.5–38.5°N, 66.5–100°E)", style="Section.TLabel").pack(side="left")

        mode_row = tk.Frame(c2, bg=CARD)
        mode_row.pack(fill="x", pady=(0, 8))
        ttk.Radiobutton(
            mode_row, text="Area Range (Bounding Box)", variable=self.mode_choice, value="box", command=self._toggle_mode
        ).pack(side="left", padx=(0, 20))
        ttk.Radiobutton(
            mode_row, text="Single Point (Nearest Grid Cell)", variable=self.mode_choice, value="point", command=self._toggle_mode
        ).pack(side="left")

        self.box_frame = tk.Frame(c2, bg=CARD)
        self.box_frame.pack(fill="x")
        for col, (lbl, var) in enumerate([
            ("Min Lat (°N):", self.min_lat),
            ("Max Lat (°N):", self.max_lat),
            ("Min Lon (°E):", self.min_lon),
            ("Max Lon (°E):", self.max_lon),
        ]):
            tk.Label(self.box_frame, text=lbl, bg=CARD, fg=BLUE, font=("Segoe UI", 9, "bold")).grid(row=0, column=col * 2, sticky="w", padx=(0 if col == 0 else 12, 4))
            ttk.Entry(self.box_frame, textvariable=var, width=9).grid(row=0, column=col * 2 + 1, sticky="w")

        self.point_frame = tk.Frame(c2, bg=CARD)
        tk.Label(self.point_frame, text="Latitude (°N):", bg=CARD, fg=BLUE, font=("Segoe UI", 9, "bold")).pack(side="left")
        ttk.Entry(self.point_frame, textvariable=self.pt_lat, width=12).pack(side="left", padx=(6, 20))
        tk.Label(self.point_frame, text="Longitude (°E):", bg=CARD, fg=BLUE, font=("Segoe UI", 9, "bold")).pack(side="left")
        ttk.Entry(self.point_frame, textvariable=self.pt_lon, width=12).pack(side="left", padx=(6, 0))

        # Card 3: Output Folder & Actions
        c3 = tk.Frame(body, bg=CARD, highlightbackground=BORDER, highlightthickness=1, padx=16, pady=12)
        c3.pack(fill="x", pady=(0, 10))

        ttk.Label(c3, text="3. OUTPUT CSV LOCATION", style="Section.TLabel").pack(anchor="w", pady=(0, 8))
        out_row = tk.Frame(c3, bg=CARD)
        out_row.pack(fill="x", pady=(0, 6))
        ttk.Entry(out_row, textvariable=self.save_dir).pack(side="left", fill="x", expand=True, padx=(0, 8))
        ttk.Button(out_row, text="Browse Folder…", style="Secondary.TButton", command=self._browse_dir).pack(side="left")

        ttk.Checkbutton(c3, text="Keep raw IMD .grd files in a subfolder", variable=self.keep_raw).pack(anchor="w", pady=(2, 8))

        btn_row = tk.Frame(c3, bg=CARD)
        btn_row.pack(fill="x")
        self.download_btn = ttk.Button(btn_row, text="Download IMD Data & Export CSV", style="Primary.TButton", command=self._start_download)
        self.download_btn.pack(side="left")

        self.open_folder_btn = ttk.Button(btn_row, text="Open Output Folder", style="Secondary.TButton", command=self._open_folder)
        self.open_folder_btn.pack(side="left", padx=(10, 0))

        self.progress = ttk.Progressbar(c3, mode="indeterminate")
        self.progress.pack(fill="x", pady=(10, 0))

        # Card 4: Live Log
        c4 = tk.Frame(body, bg=CARD, highlightbackground=BORDER, highlightthickness=1, padx=16, pady=10)
        c4.pack(fill="both", expand=True)

        ttk.Label(c4, text="STATUS LOG", style="Section.TLabel").pack(anchor="w", pady=(0, 6))
        self.log_box = tk.Text(
            c4,
            height=9,
            bg=BLUE_DARK,
            fg="#EBF0FA",
            font=("Consolas", 9),
            relief="flat",
            padx=10,
            pady=8,
            state="disabled",
            wrap="word",
        )
        self.log_box.pack(fill="both", expand=True)

        footer = tk.Label(
            self,
            text="Powered by imdlib (IMD Pune)  •  https://geostatskills.github.io/",
            bg=BG,
            fg=MUTED,
            font=("Segoe UI", 8),
        )
        footer.pack(pady=(0, 8))

        self._log("Ready. Select variable, year range, coordinates, and click Download.")

    def _toggle_mode(self):
        if self.mode_choice.get() == "box":
            self.point_frame.pack_forget()
            self.box_frame.pack(fill="x")
        else:
            self.box_frame.pack_forget()
            self.point_frame.pack(fill="x")

    def _apply_preset(self, _event=None):
        p = PRESETS.get(self.preset_choice.get())
        if not p:
            return
        min_lat, max_lat, min_lon, max_lon, lat, lon = p
        self.min_lat.set(str(min_lat))
        self.max_lat.set(str(max_lat))
        self.min_lon.set(str(min_lon))
        self.max_lon.set(str(max_lon))
        self.pt_lat.set(str(lat))
        self.pt_lon.set(str(lon))

    def _browse_dir(self):
        chosen = filedialog.askdirectory(initialdir=self.save_dir.get() or os.path.expanduser("~"))
        if chosen:
            self.save_dir.set(chosen)

    def _open_folder(self):
        path = self.save_dir.get().strip()
        if os.path.isdir(path):
            if sys.platform == "win32":
                os.startfile(path)
            else:
                messagebox.showinfo("Output Folder", path)

    def _log(self, msg):
        def _append():
            self.log_box.configure(state="normal")
            ts = datetime.datetime.now().strftime("%H:%M:%S")
            self.log_box.insert("end", f"[{ts}] {msg}\n")
            self.log_box.see("end")
            self.log_box.configure(state="disabled")
        self.after(0, _append)

    def _validate(self):
        v = self.var_choice.get()
        meta = VAR_META[v]
        try:
            sy = int(self.start_year.get().strip())
            ey = int(self.end_year.get().strip())
        except ValueError:
            raise ValueError("Start Year and End Year must be whole numbers.")

        cur_year = datetime.date.today().year
        if sy < meta["min_year"] or ey > cur_year:
            raise ValueError(f"For {meta['label']}, years must be between {meta['min_year']} and {cur_year}.")
        if ey < sy:
            raise ValueError("End Year must be greater than or equal to Start Year.")

        mode = self.mode_choice.get()
        if mode == "point":
            lat = float(self.pt_lat.get().strip())
            lon = float(self.pt_lon.get().strip())
            if not (6.5 <= lat <= 38.5 and 66.5 <= lon <= 100.0):
                raise ValueError("IMD India grid covers Lat 6.5–38.5°N and Lon 66.5–100.0°E.")
            coords = (lat, lon)
        else:
            min_lat = float(self.min_lat.get().strip())
            max_lat = float(self.max_lat.get().strip())
            min_lon = float(self.min_lon.get().strip())
            max_lon = float(self.max_lon.get().strip())
            if min_lat >= max_lat or min_lon >= max_lon:
                raise ValueError("Min Lat/Lon must be smaller than Max Lat/Lon.")
            if not (6.5 <= min_lat and max_lat <= 38.5 and 66.5 <= min_lon and max_lon <= 100.0):
                raise ValueError("IMD India grid covers Lat 6.5–38.5°N and Lon 66.5–100.0°E.")
            coords = (min_lat, max_lat, min_lon, max_lon)

        out_dir = self.save_dir.get().strip()
        if not out_dir or not os.path.isdir(out_dir):
            raise ValueError("Please select a valid output folder.")

        return v, sy, ey, mode, coords, out_dir

    def _start_download(self):
        if self.downloading:
            return
        try:
            params = self._validate()
        except ValueError as exc:
            messagebox.showerror("Invalid Input", str(exc))
            return

        self.downloading = True
        self.download_btn.configure(state="disabled")
        self.progress.start(12)
        threading.Thread(target=self._run_worker, args=params, daemon=True).start()

    def _run_worker(self, v, sy, ey, mode, coords, out_dir):
        import shutil
        import tempfile

        meta = VAR_META[v]
        tmp_dir = None
        try:
            self._log("Loading imdlib, xarray & pandas...")
            import imdlib as imd

            if self.keep_raw.get():
                file_dir = os.path.join(out_dir, f"imd_raw_{v}_{sy}_{ey}")
                os.makedirs(file_dir, exist_ok=True)
            else:
                tmp_dir = tempfile.mkdtemp(prefix="geostat_imd_")
                file_dir = tmp_dir

            self._log(f"Downloading IMD {meta['label']} for {sy}–{ey} from IMD Pune...")
            data = imd.get_data(v, sy, ey, fn_format="yearwise", file_dir=file_dir)
            ds = data.get_xarray()

            self._log("Cleaning missing values (-999 -> NaN) and formatting wide CSV (var_lat_lon)...")
            ds = ds.where(ds[v] != -999)

            def fmt_coord(val):
                s = f"{float(val):.2f}".rstrip("0")
                return s + "0" if s.endswith(".") else s

            if mode == "point":
                lat, lon = coords
                sub = ds.sel(lat=lat, lon=lon, method="nearest")
                actual_lat = float(sub["lat"].values)
                actual_lon = float(sub["lon"].values)
                col_name = f"{v}_{fmt_coord(actual_lat)}_{fmt_coord(actual_lon)}"
                df = sub.to_dataframe().reset_index()[["time", v]].rename(columns={v: col_name})
            else:
                min_lat, max_lat, min_lon, max_lon = coords
                sub = ds.sel(lat=slice(min_lat, max_lat), lon=slice(min_lon, max_lon))
                raw_df = sub.to_dataframe().reset_index()
                raw_df = raw_df.dropna(subset=[v])
                raw_df["col_name"] = [
                    f"{v}_{fmt_coord(la)}_{fmt_coord(lo)}"
                    for la, lo in zip(raw_df["lat"], raw_df["lon"])
                ]
                df = (
                    raw_df.pivot(index="time", columns="col_name", values=v)
                    .sort_index()
                    .reset_index()
                )
                df.columns.name = None

            out_csv = os.path.join(out_dir, f"imd_{v}_{sy}_{ey}.csv")
            df.to_csv(out_csv, index=False)
            self.last_output_csv = out_csv

            n_cols = max(0, len(df.columns) - 1)
            self._log(f"SUCCESS! Saved {len(df):,} dates × {n_cols:,} grid column(s) to:\n{out_csv}")
            self.after(0, lambda: messagebox.showinfo("Download Complete", f"Saved {len(df):,} dates × {n_cols:,} grid column(s) to:\n\n{out_csv}"))

        except Exception as exc:
            self._log(f"ERROR: {exc}")
            self.after(0, lambda e=exc: messagebox.showerror("Download Failed", f"Could not download IMD data:\n\n{e}"))
        finally:
            if tmp_dir and os.path.isdir(tmp_dir):
                shutil.rmtree(tmp_dir, ignore_errors=True)
            self.after(0, self._finish_download)

    def _finish_download(self):
        self.downloading = False
        self.progress.stop()
        self.download_btn.configure(state="normal")


if __name__ == "__main__":
    app = GeoStatIMDApp()
    app.mainloop()

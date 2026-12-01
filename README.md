# UrgentCare Market Dashboard

A personal concept exploring how healthcare leaders can monitor multi-clinic performance, identify exceptions and spot trends in one view.

![Dashboard screenshot](dashboard-full.png)

## Features
- **Today / Monthly** toggle — switch between operational and strategic views
- **Market Health Score** — composite of volume, revenue, satisfaction and staffing
- **Exception Panel** — surfaces clinics needing attention, most severe first
- **Clinic Performance** table — sortable, ranked by overall score
- Trend, satisfaction-vs-utilization and visit-reason charts with hover/keyboard tooltips
- Responsive (desktop → phone), light/dark mode, WCAG-minded accessibility

## Run locally
No build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

All clinics, figures and trends are fictional sample data.

/* UrgentCare Market Dashboard — vanilla JS, no dependencies. All data is fictional. */
(function () {
  "use strict";

  /* ---------------- Data ---------------- */
  const MARKETS = {
    austin: { name: "Austin Metro", seed: 0 },
    sanantonio: { name: "San Antonio", seed: 11 },
    dallas: { name: "Dallas North", seed: 29 }
  };

  // Monthly baseline (Austin). rev = revenue change vs prior period (%).
  const BASE = [
    { name: "Northgate",   patients: 2100, wait: 14, sat: 9.1, util: 88, lwbs: 1.9, vph: 2.45, score: 92, delta: 3,  rev: 6.2 },
    { name: "Riverside",   patients: 1950, wait: 15, sat: 8.9, util: 84, lwbs: 2.2, vph: 2.38, score: 88, delta: 2,  rev: 5.1 },
    { name: "Westfield",   patients: 1800, wait: 17, sat: 8.3, util: 87, lwbs: 2.6, vph: 2.41, score: 80, delta: -2, rev: 3.4 },
    { name: "Sunridge",    patients: 1770, wait: 16, sat: 8.9, util: 82, lwbs: 2.5, vph: 2.33, score: 81, delta: 1,  rev: 4.0 },
    { name: "Oakwood",     patients: 1560, wait: 21, sat: 8.5, util: 81, lwbs: 5.1, vph: 2.31, score: 70, delta: 0,  rev: 1.2 },
    { name: "Brookside",   patients: 1450, wait: 16, sat: 8.7, util: 79, lwbs: 2.8, vph: 2.22, score: 77, delta: 4,  rev: 2.9 },
    { name: "Maple Grove", patients: 1280, wait: 15, sat: 8.8, util: 76, lwbs: 3.0, vph: 1.96, score: 77, delta: 5,  rev: 2.1 },
    { name: "Eastview",    patients: 880,  wait: 22, sat: 8.0, util: 70, lwbs: 5.9, vph: 2.04, score: 64, delta: 7,  rev: 0.4 },
    { name: "Clearwater",  patients: 1150, wait: 28, sat: 7.4, util: 65, lwbs: 9.8, vph: 1.91, score: 51, delta: -5, rev: -4.1 },
    { name: "Hillside",    patients: 1010, wait: 25, sat: 7.8, util: 61, lwbs: 7.6, vph: 2.28, score: 57, delta: -1, rev: -1.6 }
  ];

  const TARGET = { wait: 20, sat: 8.5, lwbs: 5, vph: 2.3, util: 80 };
  const REV_PER_PATIENT = 210.7;

  const VISIT_REASONS = [
    { name: "Respiratory", share: 29, delta: 18, color: "#3653d6" },
    { name: "Injury", share: 24, delta: -6, color: "#9aa3b2" },
    { name: "Flu / COVID", share: 18, delta: 28, color: "#06b6d4" },
    { name: "Pediatrics", share: 12, delta: 4, color: "#f97316" },
    { name: "Occupational Health", share: 9, delta: 15, color: "#6d5ce8" },
    { name: "Other", share: 8, delta: -9, color: "#cdd3dd" }
  ];

  const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const MONTH_THIS = [13650, 13900, 13450, 14300, 14150, 13700, 13400, 13950, 14200, 14400, 14500, 14950];
  const MONTH_LY = [12300, 12650, 12050, 12900, 12700, 12250, 12000, 12500, 12800, 12950, 13050, 13470];
  const HOURS = ["7a", "8a", "9a", "10a", "11a", "12p", "1p", "2p", "3p", "4p", "5p", "6p", "7p", "8p"];
  const HOUR_SHAPE = [0.045, 0.075, 0.09, 0.088, 0.08, 0.072, 0.066, 0.064, 0.068, 0.074, 0.085, 0.08, 0.065, 0.048];

  /* ---------------- Helpers ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const round1 = (v) => Math.round(v * 10) / 10;
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const fmtK = (n) => (n >= 1000 ? round1(n / 1000) + "k" : String(Math.round(n)));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }
  const status = (score) => (score >= 75 ? "ok" : score >= 55 ? "watch" : "crit");
  const STATUS_LABEL = { ok: "On track", watch: "Watch", crit: "Critical" };
  const arrow = (d) => (d > 0 ? "↑" : d < 0 ? "↓" : "→");

  const ICON = {
    up: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    down: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
    trendUp: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:13px;height:13px"><path d="m3 17 6-6 4 4 8-8M15 7h6v6"/></svg>',
    trendDown: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:13px;height:13px"><path d="m3 7 6 6 4-4 8 8M15 17h6v-6"/></svg>',
    check: '<svg class="icon t-good" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    warn: '<svg class="icon t-warn" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/></svg>',
    alert: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>'
  };

  /* ---------------- Dataset builder ---------------- */
  function buildData(marketKey, view, refreshTick) {
    const market = MARKETS[marketKey];
    const rnd = mulberry32(market.seed * 1000 + (view === "today" ? 7 : 1) + refreshTick * 97);
    const j = (amp) => (rnd() * 2 - 1) * amp;

    let clinics = BASE.map((c) => Object.assign({}, c));

    if (market.seed) {
      const mrnd = mulberry32(market.seed);
      const mj = (amp) => (mrnd() * 2 - 1) * amp;
      clinics = clinics.map((c) => {
        const sat = clamp(round1(c.sat + mj(0.5)), 6.6, 9.6);
        const wait = Math.round(clamp(c.wait + mj(4), 10, 34));
        const lwbs = round1(clamp(c.lwbs + mj(1.8), 0.8, 12));
        const score = Math.round(clamp(c.score + (sat - c.sat) * 12 - (wait - c.wait) * 1.4 - (lwbs - c.lwbs) * 1.5, 38, 96));
        return Object.assign(c, {
          patients: Math.round((c.patients * (0.82 + mrnd() * 0.34)) / 10) * 10,
          sat, wait, lwbs, score,
          util: Math.round(clamp(c.util + mj(6), 55, 94)),
          vph: Math.round(clamp(c.vph + mj(0.2), 1.7, 2.7) * 100) / 100,
          delta: Math.round(mj(6)),
          rev: round1(c.rev + mj(3))
        });
      });
    }

    if (view === "today") {
      clinics = clinics.map((c) => {
        const sat = clamp(round1(c.sat + j(0.35)), 6.5, 9.8);
        const wait = Math.round(clamp(c.wait + j(5), 8, 40));
        const lwbs = round1(clamp(c.lwbs + j(1.6), 0, 14));
        const score = Math.round(clamp(c.score + (sat - c.sat) * 10 - (wait - c.wait) * 1.2, 35, 97));
        return Object.assign(c, {
          patients: Math.round((c.patients / 30) * (0.85 + rnd() * 0.3)),
          sat, wait, lwbs, score,
          util: Math.round(clamp(c.util + j(8), 50, 98)),
          vph: Math.round(clamp(c.vph + j(0.25), 1.6, 2.9) * 100) / 100,
          delta: score - c.score,
          rev: round1(c.rev + j(4))
        });
      });
    } else if (refreshTick) {
      clinics.forEach((c) => { c.patients += Math.round(j(8)); });
    }

    clinics.forEach((c) => { c.status = status(c.score); });
    // rank by score (ties: more patients first)
    [...clinics].sort((a, b) => b.score - a.score || b.patients - a.patients).forEach((c, i) => { c.rank = i + 1; });

    const total = clinics.reduce((s, c) => s + c.patients, 0);
    const wAvg = (k) => clinics.reduce((s, c) => s + c[k] * c.patients, 0) / total;
    const avgWait = wAvg("wait");
    const avgSat = wAvg("sat");
    const revenue = total * REV_PER_PATIENT;
    const critical = clinics.filter((c) => c.status === "crit").length;
    const watch = clinics.filter((c) => c.status === "watch").length;

    // Health composite (each dimension out of 25)
    const isBase = !market.seed && view === "monthly" && !refreshTick;
    const health = isBase
      ? [
          { name: "Volume", pts: 12, delta: -13 },
          { name: "Revenue", pts: 25, delta: 0 },
          { name: "Satisfaction", pts: 12, delta: -13 },
          { name: "Staffing", pts: 12, delta: 0 }
        ]
      : [
          { name: "Volume", pts: Math.round(clamp(10 + j(8), 4, 25)), delta: Math.round(j(12)) },
          { name: "Revenue", pts: Math.round(clamp(21 + j(5), 8, 25)), delta: Math.round(j(6)) },
          { name: "Satisfaction", pts: Math.round(clamp((avgSat - 7.6) * 22, 4, 25)), delta: Math.round(j(12)) },
          { name: "Staffing", pts: Math.round(clamp(13 + j(6), 4, 25)), delta: Math.round(j(5)) }
        ];
    const healthScore = health.reduce((s, h) => s + h.pts, 0);
    const healthDelta = isBase ? -19 : health.reduce((s, h) => s + h.delta, 0);

    const staffing = view === "today"
      ? { gap: Math.max(0, Math.round(1 + j(1.4))), shifts: Math.max(0, Math.round(2 + j(2))) }
      : { gap: isBase ? 2 : Math.max(0, Math.round(2 + j(2))), shifts: isBase ? 4 : Math.max(1, Math.round(4 + j(3))) };
    const riskPts = staffing.gap * 2 + staffing.shifts;
    staffing.level = riskPts >= 9 ? "High" : riskPts >= 4 ? "Moderate" : "Low";

    let patientsDelta = isBase ? 3.1 : round1(j(6) + 1);
    const revenueDelta = isBase ? 5.4 : round1(j(6) + 2);

    // Volume series
    let volume;
    if (view === "monthly") {
      const scale = total / MONTH_THIS[11];
      const vrnd = mulberry32(market.seed + 5);
      const jit = market.seed ? 0.03 : 0;
      const thisYear = MONTH_THIS.map((v, i) => Math.round(i === 11 ? total : v * scale * (1 + (vrnd() - 0.5) * jit)));
      const lastYear = MONTH_LY.map((v) => Math.round(v * scale * (1 + (vrnd() - 0.5) * jit)));
      const plan = thisYear.map((v, i) => Math.round(((v * 0.6 + (i ? thisYear[i - 1] : v) * 0.4) * 1.01) / 50) * 50);
      const prev = thisYear[10];
      volume = {
        labels: MONTHS,
        subtitle: "All 10 clinics · Last 12 months",
        series: [
          { name: "This Year", values: thisYear, color: "#3653d6", dash: null, width: 3 },
          { name: "Plan", values: plan, color: "#f97316", dash: "7 5", width: 2.25 },
          { name: "Last Year", values: lastYear, color: "#8a93a3", dash: "2 5", width: 2 }
        ],
        tiles: [
          { label: "This Month", value: fmt(total), note: `${arrow(total - lastYear[11])} ${Math.round(((total / lastYear[11]) - 1) * 100)}% vs last year`, noteClass: total >= lastYear[11] ? "t-good" : "t-bad", note2: `${Math.round((total / plan[11]) * 100)}% of plan` },
          { label: "Last Month", value: fmt(prev) },
          { label: "Nov Last Year", value: fmt(lastYear[11]) }
        ]
      };
    } else {
      const vrnd = mulberry32(market.seed + 77 + refreshTick);
      const today = HOUR_SHAPE.map((s) => Math.round(total * s * (1 + (vrnd() - 0.5) * 0.12)));
      const lastWeek = HOUR_SHAPE.map((s) => Math.round(total * s * (0.92 + (vrnd() - 0.5) * 0.12)));
      const plan = HOUR_SHAPE.map((s) => Math.round(total * s * 1.03));
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      const t = sum(today), lw = sum(lastWeek), p = sum(plan);
      patientsDelta = round1((t / lw - 1) * 100);
      volume = {
        labels: HOURS,
        subtitle: "All 10 clinics · Arrivals by hour",
        series: [
          { name: "Today", values: today, color: "#3653d6", dash: null, width: 3 },
          { name: "Plan", values: plan, color: "#f97316", dash: "7 5", width: 2.25 },
          { name: "Same Day Last Week", values: lastWeek, color: "#8a93a3", dash: "2 5", width: 2 }
        ],
        tiles: [
          { label: "Today", value: fmt(t), note: `${arrow(t - lw)} ${Math.abs(Math.round(((t / lw) - 1) * 100))}% vs last week`, noteClass: t >= lw ? "t-good" : "t-bad", note2: `${Math.round((t / p) * 100)}% of plan` },
          { label: "Last Week", value: fmt(lw) },
          { label: "Plan", value: fmt(p) }
        ]
      };
    }

    const reasons = VISIT_REASONS.map((r) => Object.assign({}, r, {
      delta: isBase ? r.delta : Math.round(r.delta + j(6)),
      count: Math.round((total * r.share) / 100)
    }));

    return { market, view, clinics, total, avgWait, avgSat, revenue, critical, watch, health, healthScore, healthDelta, staffing, patientsDelta, revenueDelta, volume, reasons };
  }

  /* ---------------- State ---------------- */
  const state = { market: "austin", view: "monthly", sortKey: "rank", sortDir: "asc", refresh: 0, data: null };
  const $ = (id) => document.getElementById(id);
  const live = $("live");
  function announce(msg) { live.textContent = ""; setTimeout(() => { live.textContent = msg; }, 50); }

  /* ---------------- KPIs ---------------- */
  function renderKpis(d) {
    const monthly = d.view === "monthly";
    $("health-value").textContent = d.healthScore;
    const hv = $("health-value").parentElement;
    hv.className = "health__value " + (d.healthScore >= 75 ? "t-good" : d.healthScore >= 55 ? "t-warn" : "t-bad");
    const hd = $("health-delta");
    hd.className = "pill " + (d.healthDelta < 0 ? "t-bad" : "t-good");
    hd.innerHTML = `${d.healthDelta < 0 ? ICON.trendDown : ICON.trendUp}${d.healthDelta > 0 ? "+" : ""}${d.healthDelta} pts<span class="sr-only"> ${monthly ? "versus last month" : "versus yesterday"}</span>`;
    hd.nextElementSibling.textContent = monthly ? "vs last month" : "vs yesterday";

    $("health-list").innerHTML = d.health.map((h) => {
      const good = h.pts >= 20;
      const dTxt = h.delta < 0 ? `−${Math.abs(h.delta)}` : h.delta > 0 ? `+${h.delta}` : "";
      return `<li>${good ? ICON.check : ICON.warn}<span class="h-name">${h.name}<span class="sr-only">, ${good ? "healthy" : "needs attention"},</span></span><span class="h-pts">${h.pts}/25<span class="sr-only"> points</span></span><span class="h-d ${h.delta < 0 ? "t-bad" : "t-good"}">${dTxt ? dTxt + '<span class="sr-only"> points change</span>' : ""}</span></li>`;
    }).join("");

    const lvl = $("staff-level");
    lvl.textContent = d.staffing.level;
    lvl.className = "tag" + (d.staffing.level === "Low" ? " is-low" : d.staffing.level === "High" ? " is-high" : "");
    $("staff-gap").textContent = d.staffing.gap;
    $("staff-shifts").textContent = d.staffing.shifts;
    const cov = $("staff-coverage");
    cov.className = "kpi__foot " + (d.staffing.level === "Low" ? "t-good" : d.staffing.level === "High" ? "t-bad" : "t-warn");
    cov.innerHTML = `${ICON.alert}Coverage: ${d.staffing.level}`;

    $("k-patients-l").textContent = monthly ? "Patients This Month" : "Patients Today";
    $("k-patients").textContent = fmt(d.total);
    const pd = $("k-patients-d");
    pd.className = "kpi__foot " + (d.patientsDelta >= 0 ? "t-good" : "t-bad");
    pd.innerHTML = `${d.patientsDelta >= 0 ? ICON.up : ICON.down}<span><span class="sr-only">${d.patientsDelta >= 0 ? "Up" : "Down"} </span>${Math.abs(d.patientsDelta)}% vs ${monthly ? "last month" : "last week"}</span>`;

    $("k-time").textContent = Math.round(d.avgWait) + " min";
    const td = $("k-time-d");
    td.className = "kpi__foot " + (d.avgWait <= TARGET.wait ? "t-good" : "t-bad");
    td.textContent = `Target: ≤ ${TARGET.wait} min`;
    $("k-time").setAttribute("aria-label", `${Math.round(d.avgWait)} minutes`);

    $("k-sat").textContent = d.avgSat.toFixed(1) + " / 10";
    const sd = $("k-sat-d");
    sd.className = "kpi__foot " + (d.avgSat >= TARGET.sat ? "t-good" : "t-warn");
    sd.textContent = `Target: ≥ ${TARGET.sat}`;

    $("k-rev-l").textContent = monthly ? "Revenue This Month" : "Revenue Today";
    $("k-rev").textContent = d.revenue >= 1e6 ? `$${(d.revenue / 1e6).toFixed(2)}M` : `$${fmtK(d.revenue)}`;
    const rd = $("k-rev-d");
    rd.className = "kpi__foot " + (d.revenueDelta >= 0 ? "t-good" : "t-bad");
    rd.innerHTML = `${d.revenueDelta >= 0 ? ICON.up : ICON.down}<span><span class="sr-only">${d.revenueDelta >= 0 ? "Up" : "Down"} </span>${Math.abs(d.revenueDelta)}% vs ${monthly ? "last month" : "last week"}</span>`;

    $("k-att").textContent = `${d.critical} / ${d.clinics.length}`;
    $("k-att").setAttribute("aria-label", `${d.critical} of ${d.clinics.length} clinics critical`);
    const ad = $("k-att-d");
    ad.className = "kpi__foot " + (d.critical ? "t-bad" : d.watch ? "t-warn" : "t-good");
    ad.textContent = d.critical ? `Action required · ${d.watch} watch` : d.watch ? `${d.watch} on watch` : "All clinics on track";
  }

  /* ---------------- Table ---------------- */
  const COL_LABEL = { name: "Clinic", patients: "Patients", wait: "Wait time", sat: "Patient satisfaction", util: "Utilization", lwbs: "Left without being seen", vph: "Visits per hour", score: "Overall score", rank: "Rank" };

  function renderTable(d) {
    const rows = [...d.clinics].sort((a, b) => {
      const k = state.sortKey;
      const av = a[k], bv = b[k];
      const cmp = typeof av === "string" ? av.localeCompare(bv) : av - bv;
      return state.sortDir === "asc" ? cmp : -cmp;
    });
    const tone = (good, warn) => (good ? "t-good" : warn ? "t-warn" : "t-bad");
    const fill = (good, warn) => (good ? "#22c55e" : warn ? "#f97316" : "#ef4444");

    $("perf-body").innerHTML = rows.map((c) => {
      const waitGood = c.wait <= 18, waitWarn = c.wait <= 25;
      const satGood = c.sat >= TARGET.sat, satWarn = c.sat >= 7.6;
      const lwbsGood = c.lwbs <= 3.5, lwbsWarn = c.lwbs <= 8;
      const vphGood = c.vph >= TARGET.vph;
      const dCls = c.delta > 0 ? "t-good" : c.delta < 0 ? "t-bad" : "t-muted";
      return `<tr>
        <td class="col-rank"><span class="rank rank--${c.status}" title="${STATUS_LABEL[c.status]}">${c.rank}</span><span class="sr-only">, ${STATUS_LABEL[c.status]}</span></td>
        <th scope="row" class="col-name"><span class="clinic-name">${esc(c.name)}</span></th>
        <td class="num">${fmt(c.patients)}</td>
        <td class="num ${tone(waitGood, waitWarn)}">${c.wait}m<span class="sr-only">inutes</span></td>
        <td><div class="meter"><div class="meter__track" aria-hidden="true"><div class="meter__fill" style="width:${c.sat * 10}%;background:${fill(satGood, satWarn)}"></div></div><span class="meter__val ${tone(satGood, satWarn)}">${c.sat.toFixed(1)}</span></div></td>
        <td><div class="meter"><div class="meter__track" aria-hidden="true"><div class="meter__fill" style="width:${c.util}%;background:#3653d6"></div></div><span class="meter__val">${c.util}%</span></div></td>
        <td class="num ${tone(lwbsGood, lwbsWarn)}">${c.lwbs.toFixed(1)}%</td>
        <td class="num"><span class="${vphGood ? "t-good" : "t-warn"}">${c.vph.toFixed(2)}</span><span class="sub-target">tgt ${TARGET.vph}</span></td>
        <td class="num"><span class="score"><span class="sub-target">Score</span><span><span class="score__val t-${c.status === "ok" ? "good" : c.status === "watch" ? "warn" : "bad"}">${c.score}</span>${c.delta ? `<span class="score__d ${dCls}" aria-label="${c.delta > 0 ? "up" : "down"} ${Math.abs(c.delta)}">${arrow(c.delta)}${Math.abs(c.delta)}</span>` : ""}</span></span></td>
      </tr>`;
    }).join("");

    document.querySelectorAll(".perf thead th[data-key]").forEach((th) => {
      const k = th.dataset.key;
      const active = k === state.sortKey || (state.sortKey === "rank" && k === "score");
      if (active) th.setAttribute("aria-sort", state.sortKey === "rank" ? (state.sortDir === "asc" ? "descending" : "ascending") : state.sortDir === "asc" ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    });
  }

  function initSort() {
    document.querySelectorAll(".perf thead th[data-key] button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.parentElement.dataset.key;
        const current = state.sortKey === "rank" ? "score" : state.sortKey;
        if (k === current) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortKey = k;
          // sensible first direction: text A→Z, "lower is better" metrics ascending, others descending
          state.sortDir = k === "name" || k === "wait" || k === "lwbs" ? "asc" : "desc";
        }
        if (state.sortKey === "rank") state.sortKey = "score";
        renderTable(state.data);
        const dirTxt = state.sortDir === "asc" ? "ascending" : "descending";
        announce(`Table sorted by ${COL_LABEL[state.sortKey]}, ${dirTxt}`);
      });
    });
  }

  /* ---------------- Tooltip ---------------- */
  function tooltipFor(container) {
    let tt = container.querySelector(".tooltip");
    if (!tt) {
      tt = document.createElement("div");
      tt.className = "tooltip";
      tt.setAttribute("aria-hidden", "true");
      container.appendChild(tt);
    }
    return {
      show(html, x, y) {
        tt.innerHTML = html;
        tt.classList.add("is-on");
        const cw = container.clientWidth;
        const w = tt.offsetWidth, h = tt.offsetHeight;
        let left = x + 14;
        if (left + w > cw) left = x - w - 14;
        left = clamp(left, 0, Math.max(0, cw - w));
        tt.style.left = left + "px";
        tt.style.top = Math.max(0, y - h - 10) + "px";
      },
      hide() { tt.classList.remove("is-on"); }
    };
  }

  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * p;
  }

  function smoothPath(pts) {
    if (pts.length < 2) return "";
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const t = 0.18;
      const c1x = p1[0] + (p2[0] - p0[0]) * t, c1y = p1[1] + (p2[1] - p0[1]) * t;
      const c2x = p2[0] - (p3[0] - p1[0]) * t, c2y = p2[1] - (p3[1] - p1[1]) * t;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }

  /* ---------------- Line chart ---------------- */
  function renderVolume(d) {
    const v = d.volume;
    $("vol-sub").textContent = v.subtitle;
    $("vol-tiles").innerHTML = v.tiles.map((t) => `<div class="vol__tile"><dt>${t.label}</dt><dd>${t.value}</dd>${t.note ? `<dd class="vol__note ${t.noteClass}">${t.note}</dd><dd class="vol__note t-warn">${t.note2}</dd>` : ""}</div>`).join("");

    $("vol-legend").innerHTML = v.series.map((s) => `<li><svg viewBox="0 0 26 6" aria-hidden="true"><line x1="1" y1="3" x2="25" y2="3" stroke="${s.color}" stroke-width="3" ${s.dash ? `stroke-dasharray="${s.dash.split(" ").map((n) => n * 0.6).join(" ")}"` : ""} stroke-linecap="round"/></svg>${s.name}</li>`).join("");

    drawLine($("vol-chart"), v);

    $("vol-table").innerHTML = `<table class="mini-table"><caption class="sr-only">Patient volume by ${d.view === "monthly" ? "month" : "hour"}</caption><thead><tr><th scope="col">${d.view === "monthly" ? "Month" : "Hour"}</th>${v.series.map((s) => `<th scope="col">${s.name}</th>`).join("")}</tr></thead><tbody>${v.labels.map((l, i) => `<tr><th scope="row">${l}</th>${v.series.map((s) => `<td>${fmt(s.values[i])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }

  function drawLine(container, v) {
    container.querySelectorAll("svg").forEach((n) => n.remove());
    const W = Math.max(280, container.clientWidth);
    const H = W < 480 ? 230 : 280;
    const m = { t: 14, r: 14, b: 28, l: 44 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const all = v.series.flatMap((s) => s.values);
    const yMax = niceMax(Math.max(...all) * 1.12);
    const x = (i) => m.l + (iw * i) / (v.labels.length - 1);
    const y = (val) => m.t + ih - (val / yMax) * ih;

    const main = v.series[0];
    const last = main.values.length - 1;
    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`, height: H, role: "img", tabindex: "0", "aria-roledescription": "line chart",
      "aria-label": `${main.name} volume ranges from ${fmt(Math.min(...main.values))} to ${fmt(Math.max(...main.values))}; latest ${v.labels[last]} is ${fmt(main.values[last])}. Use left and right arrow keys to explore values.`
    });

    const axis = svgEl("g", { class: "axis" }, svg);
    const nT = yMax % 4 === 0 ? 4 : 5;
    for (let i = 0; i <= nT; i++) {
      const val = (yMax / nT) * i;
      svgEl("line", { class: "grid-line", x1: m.l, x2: W - m.r, y1: y(val), y2: y(val) }, axis);
      const t = svgEl("text", { x: m.l - 8, y: y(val) + 4, "text-anchor": "end" }, axis);
      t.textContent = fmtK(val);
    }
    const every = iw / v.labels.length < 34 ? 2 : 1;
    v.labels.forEach((l, i) => {
      if ((i % every && i !== last) || (i !== last && every > 1 && last - i < every)) return;
      const t = svgEl("text", { x: x(i), y: H - 8, "text-anchor": i === 0 ? "start" : i === last ? "end" : "middle" }, axis);
      t.textContent = l;
    });

    // area under main series
    const defs = svgEl("defs", {}, svg);
    const grad = svgEl("linearGradient", { id: "volFill", x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": main.color, "stop-opacity": 0.14 }, grad);
    svgEl("stop", { offset: "100%", "stop-color": main.color, "stop-opacity": 0 }, grad);
    const mainPts = main.values.map((val, i) => [x(i), y(val)]);
    svgEl("path", { d: smoothPath(mainPts) + ` L${x(last)},${y(0)} L${x(0)},${y(0)} Z`, fill: "url(#volFill)" }, svg);

    [...v.series].reverse().forEach((s) => {
      const pts = s.values.map((val, i) => [x(i), y(val)]);
      const attrs = { d: smoothPath(pts), fill: "none", stroke: s.color, "stroke-width": s.width, "stroke-linecap": "round", "stroke-linejoin": "round" };
      if (s.dash) attrs["stroke-dasharray"] = s.dash;
      svgEl("path", attrs, svg);
    });

    const cursor = svgEl("line", { y1: m.t, y2: m.t + ih, stroke: "#94a3b8", "stroke-width": 1, "stroke-dasharray": "3 3", opacity: 0 }, svg);
    const dots = v.series.map((s) => svgEl("circle", { r: 4.5, style: "fill:var(--surface)", stroke: s.color, "stroke-width": 2.5, opacity: 0 }, svg));
    const overlay = svgEl("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" }, svg);

    container.prepend(svg);
    const tip = tooltipFor(container);
    let idx = -1;

    function show(i) {
      idx = i;
      const cx = x(i);
      cursor.setAttribute("x1", cx); cursor.setAttribute("x2", cx); cursor.setAttribute("opacity", 1);
      v.series.forEach((s, k) => { dots[k].setAttribute("cx", cx); dots[k].setAttribute("cy", y(s.values[i])); dots[k].setAttribute("opacity", 1); });
      const scale = svg.getBoundingClientRect().width / W || 1;
      tip.show(`<strong>${v.labels[i]}</strong>${v.series.map((s) => `<div class="tt-row"><span><span class="tt-sw" style="background:${s.color}"></span>${s.name}</span><b>${fmt(s.values[i])}</b></div>`).join("")}`, cx * scale, y(main.values[i]) * scale);
    }
    function hide() {
      idx = -1; tip.hide(); cursor.setAttribute("opacity", 0); dots.forEach((dd) => dd.setAttribute("opacity", 0));
    }
    function fromEvent(e) {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      return clamp(Math.round(((px - m.l) / iw) * (v.labels.length - 1)), 0, last);
    }
    overlay.addEventListener("pointermove", (e) => show(fromEvent(e)));
    overlay.addEventListener("pointerdown", (e) => show(fromEvent(e)));
    svg.addEventListener("pointerleave", hide);
    svg.addEventListener("blur", hide);
    svg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
        e.preventDefault();
        let i = idx < 0 ? last : idx;
        if (e.key === "ArrowRight") i = Math.min(last, i + 1);
        if (e.key === "ArrowLeft") i = Math.max(0, i - 1);
        if (e.key === "Home") i = 0;
        if (e.key === "End") i = last;
        show(i);
        announce(`${v.labels[i]}: ${v.series.map((s) => `${s.name} ${fmt(s.values[i])}`).join(", ")}`);
      } else if (e.key === "Escape") hide();
    });
  }

  /* ---------------- Scatter ---------------- */
  const STATUS_COLOR = { ok: "#22c55e", watch: "#f97316", crit: "#ef4444" };
  const STATUS_FILL = { ok: "var(--ok-fill)", watch: "var(--watch-fill)", crit: "var(--crit-fill)" };

  function renderScatter(d) {
    const container = $("sc-chart");
    container.querySelectorAll("svg").forEach((n) => n.remove());
    const W = Math.max(280, container.clientWidth);
    const H = W < 420 ? 270 : 300;
    const m = { t: 22, r: 18, b: 40, l: 46 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const sats = d.clinics.map((c) => c.sat), utils = d.clinics.map((c) => c.util);
    const xMin = Math.min(50, Math.floor(Math.min(...utils) / 5) * 5), xMax = 100;
    const yMin = Math.min(6.5, Math.floor(Math.min(...sats) * 2) / 2 - 0.5), yMax = 10;
    const x = (v) => m.l + ((v - xMin) / (xMax - xMin)) * iw;
    const y = (v) => m.t + ih - ((v - yMin) / (yMax - yMin)) * ih;
    const maxP = Math.max(...d.clinics.map((c) => c.patients));
    const rScale = W < 420 ? 0.75 : 1;
    const r = (p) => (6 + Math.sqrt(p / maxP) * 9) * rScale;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`, height: H, role: "group", "aria-roledescription": "bubble chart",
      "aria-label": `Satisfaction versus provider utilization for ${d.clinics.length} clinics. Reference lines at 80% utilization and 8.5 satisfaction. Tab through bubbles for details.`
    });
    const axis = svgEl("g", { class: "axis", "aria-hidden": "true" }, svg);
    const yTicks = [];
    for (let v = Math.ceil(yMin); v <= yMax; v += (yMax - yMin) > 4 ? 1 : 0.5) yTicks.push(v);
    yTicks.forEach((v) => {
      svgEl("line", { class: "grid-line", x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, axis);
      svgEl("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, axis).textContent = v;
    });
    const xStep = iw < 300 ? 25 : 10;
    for (let v = Math.ceil(xMin / xStep) * xStep; v <= xMax; v += xStep) {
      svgEl("line", { class: "grid-line", y1: m.t, y2: m.t + ih, x1: x(v), x2: x(v) }, axis);
      svgEl("text", { x: x(v), y: m.t + ih + 16, "text-anchor": "middle" }, axis).textContent = v + "%";
    }
    svgEl("text", { x: m.l + iw / 2, y: H - 4, "text-anchor": "middle" }, axis).textContent = "Provider utilization";
    svgEl("text", { x: -(m.t + ih / 2), y: 12, transform: "rotate(-90)", "text-anchor": "middle" }, axis).textContent = "Satisfaction";

    const refs = svgEl("g", { "aria-hidden": "true" }, svg);
    svgEl("line", { class: "ref-line", x1: x(TARGET.util), x2: x(TARGET.util), y1: m.t, y2: m.t + ih }, refs);
    svgEl("line", { class: "ref-line", x1: m.l, x2: W - m.r, y1: y(TARGET.sat), y2: y(TARGET.sat) }, refs);
    svgEl("text", { class: "ref-label", x: x(TARGET.util), y: m.t - 8, "text-anchor": "middle" }, refs).textContent = "80% util";
    svgEl("text", { class: "ref-label", x: W - m.r, y: y(TARGET.sat) - 5, "text-anchor": "end" }, refs).textContent = "8.5 target";

    const tip = tooltipFor(container);
    const sorted = [...d.clinics].sort((a, b) => b.patients - a.patients); // big first so small on top
    // Label placement: try several positions, skip any that overlaps a bubble or another label.
    const circles = d.clinics.map((c) => ({ x: x(c.util), y: y(c.sat), r: r(c.patients), name: c.name }));
    const labelBoxes = [
      { x0: W - m.r - 66, x1: W - m.r, y0: y(TARGET.sat) - 17, y1: y(TARGET.sat) - 2 },
      { x0: x(TARGET.util) - 30, x1: x(TARGET.util) + 30, y0: m.t - 20, y1: m.t - 4 }
    ];
    const labelPos = {};
    const prio = { crit: 0, watch: 1, ok: 2 };
    [...d.clinics].sort((a, b) => prio[a.status] - prio[b.status] || b.patients - a.patients).forEach((c) => {
      const cx = x(c.util), cy = y(c.sat), rr = r(c.patients);
      const lw = c.name.length * 6 + 4, lh = 12;
      const cands = [
        { x: cx, y: cy - rr - 4, a: "middle" }, { x: cx, y: cy + rr + 12, a: "middle" },
        { x: cx + rr + 4, y: cy + 4, a: "start" }, { x: cx - rr - 4, y: cy + 4, a: "end" },
        { x: cx + rr * 0.7, y: cy - rr - 2, a: "start" }, { x: cx - rr * 0.7, y: cy - rr - 2, a: "end" },
        { x: cx + rr * 0.7, y: cy + rr + 11, a: "start" }, { x: cx - rr * 0.7, y: cy + rr + 11, a: "end" }
      ];
      for (const p of cands) {
        const x0 = p.a === "middle" ? p.x - lw / 2 : p.a === "start" ? p.x : p.x - lw;
        const box = { x0, x1: x0 + lw, y0: p.y - lh + 2, y1: p.y + 2 };
        if (box.x0 < 2 || box.x1 > W - 2 || box.y0 < m.t - 6 || box.y1 > m.t + ih) continue;
        if (labelBoxes.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
        const hitsBubble = circles.some((o) => {
          const nx = clamp(o.x, box.x0, box.x1), ny = clamp(o.y, box.y0, box.y1);
          return (nx - o.x) ** 2 + (ny - o.y) ** 2 < (o.r - 1) ** 2;
        });
        if (hitsBubble) continue;
        labelBoxes.push(box); labelPos[c.name] = p; break;
      }
    });
    const labels = [];
    sorted.forEach((c) => {
      const cx = x(c.util), cy = y(c.sat), rr = r(c.patients);
      const g = svgEl("g", { class: "bubble", tabindex: "0", role: "img", "aria-label": `${c.name}: satisfaction ${c.sat.toFixed(1)}, utilization ${c.util}%, ${fmt(c.patients)} patients, ${STATUS_LABEL[c.status]}` }, svg);
      svgEl("circle", { class: "bubble__c", cx, cy, r: rr, style: `fill:${STATUS_FILL[c.status]}`, "fill-opacity": 0.85, stroke: STATUS_COLOR[c.status], "stroke-width": 2.25 }, g);
      const lp = labelPos[c.name];
      if (lp) labels.push([lp, c.name]);

      const html = `<strong>${esc(c.name)}</strong><div class="tt-row"><span>Satisfaction</span><b>${c.sat.toFixed(1)}</b></div><div class="tt-row"><span>Utilization</span><b>${c.util}%</b></div><div class="tt-row"><span>Patients</span><b>${fmt(c.patients)}</b></div><div class="tt-row"><span>Status</span><b>${STATUS_LABEL[c.status]}</b></div>`;
      const showTip = () => { const s = svg.getBoundingClientRect().width / W || 1; tip.show(html, cx * s, (cy - rr) * s); };
      g.addEventListener("pointerenter", showTip);
      g.addEventListener("pointerdown", showTip);
      g.addEventListener("focus", showTip);
      g.addEventListener("pointerleave", () => tip.hide());
      g.addEventListener("blur", () => tip.hide());
    });
    // labels drawn last so they sit above every bubble
    const lg = svgEl("g", { "aria-hidden": "true" }, svg);
    labels.forEach(([p, name]) => { svgEl("text", { class: "bubble__label", x: p.x, y: p.y, "text-anchor": p.a }, lg).textContent = name; });
    container.prepend(svg);

    $("sc-table").innerHTML = `<table class="mini-table"><caption class="sr-only">Satisfaction and utilization by clinic</caption><thead><tr><th scope="col">Clinic</th><th scope="col">Satisfaction</th><th scope="col">Utilization</th><th scope="col">Patients</th><th scope="col">Status</th></tr></thead><tbody>${[...d.clinics].sort((a, b) => a.rank - b.rank).map((c) => `<tr><th scope="row">${esc(c.name)}</th><td>${c.sat.toFixed(1)}</td><td>${c.util}%</td><td>${fmt(c.patients)}</td><td>${STATUS_LABEL[c.status]}</td></tr>`).join("")}</tbody></table>`;
  }

  /* ---------------- Exceptions ---------------- */
  function renderExceptions(d) {
    const list = d.clinics.filter((c) => c.status !== "ok").sort((a, b) => a.score - b.score);
    if (!list.length) { $("exceptions").innerHTML = `<li class="empty">No clinics need attention right now.</li>`; return; }
    $("exceptions").innerHTML = list.map((c) => {
      const crit = c.status === "crit";
      const chips = [];
      if (c.wait > TARGET.wait) chips.push(`Wait ${c.wait}m`);
      if (c.sat < TARGET.sat) chips.push(`Sat ${c.sat.toFixed(1)}`);
      if (c.lwbs > TARGET.lwbs) chips.push(`LWBS ${c.lwbs.toFixed(1)}%`);
      if (c.rev < 0) chips.push(`Rev ${c.rev.toFixed(1)}%`);
      if (c.util < 65) chips.push(`Util ${c.util}%`);
      if (!chips.length) chips.push("Score below 75");
      const risk = 100 - c.score;
      return `<li class="exc ${crit ? "exc--crit" : ""}">
        <div class="exc__head">
          <div><h3 class="exc__name">${esc(c.name)}</h3><span class="exc__status ${crit ? "t-bad" : "t-warn"}">${crit ? ICON.alert : ""}${STATUS_LABEL[c.status]}</span></div>
          <span class="exc__risk" title="Risk index (100 − overall score)"><span class="sr-only">Risk index </span>${risk}</span>
        </div>
        <ul class="chips" aria-label="Flagged metrics">${chips.map((t) => `<li class="chip ${crit ? "chip--crit" : ""}">${t}</li>`).join("")}</ul>
      </li>`;
    }).join("");
  }

  /* ---------------- Donut ---------------- */
  function renderDonut(d) {
    const R = 52, C = 2 * Math.PI * R, gap = 2.5;
    let off = 0;
    const segs = d.reasons.map((r, i) => {
      const len = (r.share / 100) * C;
      const mid = ((off + len / 2) / C) * 2 * Math.PI; // angle from 12 o'clock (svg is rotated -90deg)
      r._mid = mid;
      const up = r.delta >= 0;
      const s = `<circle class="donut__seg" data-i="${i}" tabindex="0" role="img" aria-label="${esc(r.name)}: ${r.share}% of visits, ${fmt(r.count)} visits, ${up ? "up" : "down"} ${Math.abs(r.delta)}%" cx="70" cy="70" r="${R}" fill="none" stroke="${r.color}" stroke-width="24" stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}"/>`;
      off += len;
      return s;
    }).join("");
    const donut = $("donut");
    donut.innerHTML = `<svg viewBox="0 0 140 140" role="group" aria-label="Visit reason share. Tab through slices for details.">${segs}</svg><div class="donut__center" aria-hidden="true"><strong>${fmt(d.total)}</strong><span>Total visits</span></div>`;
    $("visit-body").innerHTML = d.reasons.map((r, i) => {
      const up = r.delta >= 0;
      return `<tr data-i="${i}"><td><span class="swatch" style="background:${r.color}" aria-hidden="true"></span>${r.name}</td><td>${r.share}%</td><td>(${fmt(r.count)})</td><td class="${up ? "t-good" : "t-bad"}">${up ? ICON.trendUp : ICON.trendDown} <span class="sr-only">${up ? "up" : "down"} </span>${up ? "+" : "−"}${Math.abs(r.delta)}%</td></tr>`;
    }).join("");

    const visit = donut.parentElement;
    const tip = tooltipFor(visit);
    const center = donut.querySelector(".donut__center");
    const segEls = [...donut.querySelectorAll(".donut__seg")];
    const rowEls = [...$("visit-body").querySelectorAll("tr")];
    const period = d.view === "monthly" ? "last month" : "last week";

    function activate(i) {
      const r = d.reasons[i];
      const up = r.delta >= 0;
      segEls.forEach((el, k) => el.classList.toggle("is-dim", k !== i));
      segEls[i].classList.add("is-active");
      rowEls.forEach((el, k) => el.classList.toggle("is-active", k === i));
      center.innerHTML = `<strong>${r.share}%</strong><span>${esc(r.name)}</span>`;
      // position tooltip at the outer edge of the slice midpoint
      const db = donut.getBoundingClientRect(), vb = visit.getBoundingClientRect();
      const scale = db.width / 140;
      const px = db.left - vb.left + (70 + Math.sin(r._mid) * (R + 14)) * scale;
      const py = db.top - vb.top + (70 - Math.cos(r._mid) * (R + 14)) * scale;
      tip.show(`<strong><span class="tt-sw" style="background:${r.color}"></span>${esc(r.name)}</strong><div class="tt-row"><span>Share</span><b>${r.share}%</b></div><div class="tt-row"><span>Visits</span><b>${fmt(r.count)}</b></div><div class="tt-row"><span>vs ${period}</span><b style="color:${up ? "#4ade80" : "#f87171"}">${up ? "+" : "−"}${Math.abs(r.delta)}%</b></div>`, px, py);
    }
    function reset() {
      segEls.forEach((el) => el.classList.remove("is-dim", "is-active"));
      rowEls.forEach((el) => el.classList.remove("is-active"));
      center.innerHTML = `<strong>${fmt(d.total)}</strong><span>Total visits</span>`;
      tip.hide();
    }
    segEls.forEach((el) => {
      const i = +el.dataset.i;
      el.addEventListener("pointerenter", () => activate(i));
      el.addEventListener("pointerdown", () => activate(i));
      el.addEventListener("focus", () => activate(i));
      el.addEventListener("pointerleave", reset);
      el.addEventListener("blur", reset);
      el.addEventListener("keydown", (e) => { if (e.key === "Escape") { reset(); el.blur(); } });
    });
    rowEls.forEach((el) => {
      const i = +el.dataset.i;
      el.addEventListener("pointerenter", () => activate(i));
      el.addEventListener("pointerleave", reset);
    });
  }

  /* ---------------- Render all ---------------- */
  function render() {
    const d = (state.data = buildData(state.market, state.view, state.refresh));
    const viewName = state.view === "monthly" ? "Monthly" : "Today";
    document.querySelectorAll(".js-view").forEach((el) => { el.textContent = viewName; });
    document.querySelectorAll(".js-avg").forEach((el) => { el.textContent = state.view === "monthly" ? "Monthly avg" : "Today"; });
    $("page-title").textContent = `${d.market.name} Market — ${viewName} overview`;
    document.title = `${d.market.name} · ${viewName} — UrgentCare Market Dashboard`;
    renderKpis(d);
    renderTable(d);
    renderVolume(d);
    renderExceptions(d);
    renderScatter(d);
    renderDonut(d);
    const now = new Date();
    $("refreshed").textContent = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  /* ---------------- Controls ---------------- */
  document.querySelectorAll(".segmented__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.view === btn.dataset.view) return;
      state.view = btn.dataset.view;
      document.querySelectorAll(".segmented__btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
      const d = state.data;
      announce(`Showing ${state.view === "monthly" ? "monthly" : "today's"} view. ${fmt(d.total)} patients, market health ${d.healthScore} of 100, ${d.critical} critical clinics.`);
    });
  });

  $("market-select").addEventListener("change", (e) => {
    state.market = e.target.value;
    state.refresh = 0;
    render();
    const d = state.data;
    announce(`${d.market.name} market loaded. Market health ${d.healthScore} of 100.`);
  });

  $("refresh-btn").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    btn.classList.remove("is-spinning"); void btn.offsetWidth; btn.classList.add("is-spinning");
    state.refresh += 1;
    render();
    announce("Data refreshed");
  });

  let resizeRaf;
  const lastW = new WeakMap();
  const ro = new ResizeObserver((entries) => {
    const changed = entries.filter((en) => lastW.get(en.target) !== Math.round(en.contentRect.width));
    entries.forEach((en) => lastW.set(en.target, Math.round(en.contentRect.width)));
    if (!changed.length) return;
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      if (!state.data) return;
      drawLine($("vol-chart"), state.data.volume);
      renderScatter(state.data);
    });
  });

  initSort();
  render();
  ro.observe($("vol-chart"));
  ro.observe($("sc-chart"));
})();

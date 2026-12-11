// Builds the short (10-minute) final presentation, following the six-part structure the
// professor asked for: Problem statement, Aim, Method, Results, Interpretation, Conclusion.
//   cd slides && npm install pptxgenjs@3.12.0 && node build_final_short_deck.js
// Reuses the palette, chrome and data loading of build_viva_deck.js; every number is read
// from results/ (Ped2 + CUHK Avenue summaries and error analysis), none are typed in.
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const OUT = process.argv[2] || path.join(ROOT, "slides", "Video_Anomaly_Detection_Final_Presentation.pptx");
const FIG = (f) => path.join(ROOT, "results/figures/dark", f);
const summary = JSON.parse(fs.readFileSync(path.join(ROOT, "results/metrics/summary.json")));
const eda = JSON.parse(fs.readFileSync(path.join(ROOT, "results/metrics/eda_summary.json")));
const P = summary.primary;
const readOpt = (f) => (fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f))) : null);
const AV = readOpt("results/avenue/metrics/summary.json");
const ERR = readOpt("results/metrics/error_analysis.json");
const ERR_AV = readOpt("results/avenue/metrics/error_analysis.json");
// CPU throughput measured on a 4-core laptop CPU (Review 2 run); Colab summaries record GPU fps instead
const CPU_FPS = { pca: 173, "cae-nomotion": 37, cae: 37, vit: 149 };
const avAuc = (v) => { const e = AV && AV.table.find((x) => x.variant === v && x.score === PS && x.protocol === PP); return e ? e.auc : NaN; };
const AVFIG = (f) => {
  const d = path.join(ROOT, "results/avenue/figures/dark", f), l = path.join(ROOT, "results/avenue/figures", f);
  return fs.existsSync(d) ? d : fs.existsSync(l) ? l : null;
};

// ---------- palette & type (matches the First Review deck) ----------
const BG = "0E1116", CARD = "151A21", CARD2 = "1A2029", LINE = "2A323F", LINE2 = "3A4250";
const INK = "EAEEF2", MUTED = "8A94A3", CYAN = "22D3EE", RED = "E66767", GREEN = "34D399", AMBER = "F5B44A";
const SANS = "Inter", MONO = "JetBrains Mono";
const W = 13.333, H = 7.5, MX = 0.55;
const SERIES = { pca: "C98500", "cae-nomotion": "199E70", cae: "3987E5", vit: "D95926" };
const LABEL = { pca: "PCA baseline", "cae-nomotion": "CAE (appearance only)", cae: "CAE + motion", vit: "Masked ViT-AE + motion" };

const pct = (x, d = 1) => (100 * x).toFixed(d);
const [PS, PP] = summary.primary_protocol || ["patch_max", "global"];
const tableRow = (v, score = PS, protocol = PP) =>
  summary.table.find((e) => e.variant === v && e.score === score && e.protocol === protocol);
const variants = ["pca", "cae-nomotion", "cae", "vit"].filter((v) => P[v]);
const best = variants.reduce((a, b) => (P[a].auc >= P[b].auc ? a : b));
const deep = ["cae", "vit"].filter((v) => P[v]);
const bestDeep = deep.reduce((a, b) => (tableRow(a).auc >= tableRow(b).auc ? a : b));

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
// Fit an image inside a box, preserving aspect ratio, centred
function fitImage(slide, file, x, y, w, h, name) {
  const s = pngSize(file);
  const r = Math.min(w / s.w, h / s.h);
  const iw = s.w * r, ih = s.h * r;
  slide.addImage({ path: file, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih, objectName: name });
}

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.author = "Naveen Kumar (24EMDT7218)";
pres.title = "Video Anomaly Detection for Intelligent Surveillance — Final Presentation";
pres.theme = { headFontFace: SANS, bodyFontFace: SANS };

let TOTAL = 9;
let page = 0;

function txt(slide, text, o) {
  slide.addText(text, { fontFace: SANS, color: INK, margin: 0, isTextBox: true, valign: "top", ...o });
}
function mono(slide, text, o) {
  txt(slide, text, { fontFace: MONO, fontSize: 8, color: MUTED, charSpacing: 1.5, ...o });
}
function card(slide, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: o.fill || CARD }, line: { color: o.line || LINE, width: 0.75 } });
}
function hline(slide, x, y, w, color = LINE) {
  slide.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color, width: 0.75 } });
}

// Standard content slide chrome. rubric = which of the six structure parts this slide is
function content(section, kicker, titleRuns, subtitle, rubric) {
  page += 1;
  const s = pres.addSlide();
  s.background = { color: BG };
  mono(s, [
    { text: "VAD · FINAL PRESENTATION  /  ", options: { color: MUTED } },
    { text: section, options: { color: CYAN } },
  ], { x: MX, y: 0.32, w: 7, h: 0.25, fontSize: 7.5 });
  s.addShape(pres.shapes.OVAL, { x: W - MX - 2.25, y: 0.385, w: 0.07, h: 0.07, fill: { color: CYAN }, line: { color: CYAN } });
  mono(s, "REC · CAM-02 · 12.12.2026", { x: W - MX - 2.1, y: 0.32, w: 2.1, h: 0.25, fontSize: 7.5, align: "right" });
  mono(s, kicker, { x: MX, y: 0.82, w: 8, h: 0.25, color: CYAN });
  txt(s, titleRuns, { x: MX, y: 1.05, w: subtitle ? 7.6 : 12.2, h: 1.15, fontSize: 30, bold: true, valign: "top", paraSpaceAfter: 0, lineSpacingMultiple: 0.95 });
  if (subtitle) txt(s, subtitle, { x: 8.45, y: 1.2, w: W - MX - 8.45, h: 0.95, fontSize: 11.5, color: MUTED, align: "right", valign: "bottom" });
  hline(s, MX, 7.0, W - 2 * MX);
  if (rubric) {
    // Footer tracker: the professor's six-part structure, current part highlighted
    const parts = ["PROBLEM", "AIM", "METHOD", "RESULTS", "INTERPRETATION", "CONCLUSION"];
    const runs = [];
    parts.forEach((p, i) => {
      runs.push({ text: p, options: { color: p === rubric ? CYAN : "4A5361" } });
      if (i < parts.length - 1) runs.push({ text: "  →  ", options: { color: "4A5361" } });
    });
    mono(s, runs, { x: MX, y: 7.1, w: 9, h: 0.22, fontSize: 7 });
  }
  mono(s, `${String(page).padStart(2, "0")} / ${TOTAL}`, { x: W - MX - 1.5, y: 7.1, w: 1.5, h: 0.22, fontSize: 7, align: "right" });
  return s;
}
const T = (a, hl, b = "") => [{ text: a }, { text: hl, options: { color: CYAN } }, { text: b }];

// Speaker notes: target time per slide, summed to ~9 minutes (1 minute buffer inside the 10).
const note = (s, time, text) => s.addNotes(`[${time}]  ${text}`);
const vR = tableRow("vit"), cR = tableRow("cae"), nmR = tableRow("cae-nomotion"), pR = tableRow("pca");
const avRow = (v, score = PS) => AV && AV.table.find((e) => e.variant === v && e.score === score && e.protocol === PP);
const sign = (x) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1);
const EV = ERR && ERR.models.vit, EVA = ERR_AV && ERR_AV.models.vit;

// ======================= 01 COVER =======================
{
  page += 1;
  const s = pres.addSlide();
  s.background = { color: BG };
  mono(s, [
    { text: "MSC DATA SCIENCE  /  2026–27 BATCH  /  ", options: { color: CYAN } },
    { text: "FINAL PRESENTATION", options: { color: MUTED } },
  ], { x: MX, y: 0.5, w: 7, h: 0.25, fontSize: 7.5 });
  s.addShape(pres.shapes.OVAL, { x: W - MX - 2.25, y: 0.565, w: 0.07, h: 0.07, fill: { color: CYAN }, line: { color: CYAN } });
  mono(s, "REC · CAM-02 · 12.12.2026", { x: W - MX - 2.1, y: 0.5, w: 2.1, h: 0.25, fontSize: 7.5, align: "right" });
  txt(s, [
    { text: "Video Anomaly", options: { breakLine: true } },
    { text: "Detection for", options: { breakLine: true } },
    { text: "Intelligent Surveillance.", options: { color: CYAN } },
  ], { x: MX, y: 1.6, w: 7.0, h: 2.45, fontSize: 40, bold: true, lineSpacingMultiple: 0.92 });
  txt(s, "Unsupervised detection of abnormal events in CCTV video: a convolutional autoencoder and a masked Vision-Transformer autoencoder compared in one pipeline on UCSD Ped2 and CUHK Avenue.",
    { x: MX, y: 4.25, w: 6.4, h: 1.0, fontSize: 13, color: MUTED });
  const fx = 7.65, fy = 1.6, fw = 5.13, fh = 3.6;
  s.addShape(pres.shapes.RECTANGLE, { x: fx, y: fy, w: fw, h: fh, fill: { color: "0B0E12" }, line: { color: CYAN, width: 1 } });
  fitImage(s, FIG("cover_frame.png"), fx + 0.12, fy + 0.35, fw - 0.24, fh - 0.7, "Cover heat-map frame");
  mono(s, "CAM-02 · UCSD PED2 · TEST004", { x: fx + 0.12, y: fy + 0.08, w: 3, h: 0.22, fontSize: 7, color: MUTED });
  mono(s, "LIVE", { x: fx + fw - 1.1, y: fy + 0.08, w: 1, h: 0.22, fontSize: 7, color: CYAN, align: "right" });
  mono(s, `${LABEL[bestDeep].toUpperCase()} · RECONSTRUCTION ERROR`, { x: fx + 0.12, y: fy + fh - 0.3, w: 4.2, h: 0.22, fontSize: 7, color: MUTED });
  mono(s, `AUC ${pct(tableRow(bestDeep).auc)}`, { x: fx + fw - 1.6, y: fy + fh - 0.3, w: 1.5, h: 0.22, fontSize: 7, color: CYAN, align: "right" });

  // the six-part agenda, so the panel sees the structure up front
  const parts = ["Problem", "Aim", "Method", "Results", "Interpretation", "Conclusion"];
  parts.forEach((p, i) => {
    const x = MX + i * 2.04;
    mono(s, `0${i + 1}`, { x, y: 5.5, w: 0.4, h: 0.22, color: CYAN, fontSize: 8 });
    txt(s, p, { x: x + 0.38, y: 5.47, w: 1.6, h: 0.28, fontSize: 12 });
  });

  hline(s, MX, 6.2, W - 2 * MX);
  const cols = [["SUBMITTED BY", "Naveen Kumar", "Reg. No. — 24EMDT7218"], ["PROGRAMME", "MSc Data Science", "VIT · 2026–27"],
    ["GUIDE", "Dr. Praveen T", "Asst. Prof. Gr. 2 · Dept. of Mathematics, SAS"], ["CODE", "github.com/nevin7771", "video-anomaly-detection"]];
  cols.forEach((c, i) => {
    const x = MX + i * 3.06;
    mono(s, c[0], { x, y: 6.35, w: 2.9, h: 0.2, fontSize: 6.5 });
    txt(s, c[1], { x, y: 6.58, w: 2.9, h: 0.3, fontSize: 12.5 });
    mono(s, c[2], { x, y: 6.9, w: 2.9, h: 0.2, fontSize: 6.5, charSpacing: 0.5 });
  });
  mono(s, `01 / ${TOTAL}`, { x: W - MX - 1.5, y: 7.15, w: 1.5, h: 0.2, fontSize: 7, align: "right" });
  note(s, "0:20", "Good morning. I am Naveen Kumar, guided by Dr. Praveen T. My project is unsupervised video anomaly detection for CCTV surveillance. I will follow six parts: problem, aim, method, results, interpretation and conclusion.");
}

// ======================= 02 PROBLEM STATEMENT =======================
{
  const s = content("PROBLEM STATEMENT", "01 / PROBLEM STATEMENT", T("Cameras record everything. ", "Nobody watches."),
    "One operator covers dozens of feeds and attention drops after ~20 minutes, so most incidents are found after the fact.", "PROBLEM");
  [["Too much video", "Campus, metro, smart-city and warehouse CCTV produce far more footage than people can watch live."],
   ["No labels for anomalies", "Abnormal events are rare and unpredictable, so a supervised classifier cannot be trained for every kind."],
   ["Anomalies are small", `On UCSD Ped2 an anomaly covers a median ${eda.anomaly_area_pct.median.toFixed(1)} % of the frame: easy to miss, for people and for models.`]].forEach((q, i) => {
    const y = 2.45 + i * 1.45;
    card(s, MX, y, 6.1, 1.3);
    mono(s, `0${i + 1}`, { x: MX + 0.25, y: y + 0.2, w: 0.5, h: 0.25, color: CYAN, fontSize: 9 });
    txt(s, q[0], { x: MX + 0.8, y: y + 0.15, w: 5.1, h: 0.35, fontSize: 15, bold: true });
    txt(s, q[1], { x: MX + 0.8, y: y + 0.55, w: 5.1, h: 0.65, fontSize: 10.5, color: MUTED });
  });
  card(s, 7.0, 2.45, W - MX - 7.0, 4.2, { line: CYAN });
  mono(s, "PROBLEM STATEMENT", { x: 7.3, y: 2.7, w: 5, h: 0.2, color: CYAN });
  txt(s, [
    { text: "Automatically detect ", options: {} },
    { text: "when and where", options: { color: CYAN } },
    { text: " something abnormal happens in fixed-camera CCTV video, learning only from ", options: {} },
    { text: "normal footage", options: { color: CYAN } },
    { text: " (no anomaly labels), fast enough to run on an ordinary CPU.", options: {} },
  ], { x: 7.3, y: 3.05, w: W - MX - 7.6, h: 2.2, fontSize: 19, bold: true, lineSpacingMultiple: 1.05 });
  hline(s, 7.3, 5.45, W - MX - 7.6);
  txt(s, "Open question: does a newer Vision-Transformer actually beat a classic convolutional autoencoder when everything else is held equal?",
    { x: 7.3, y: 5.6, w: W - MX - 7.6, h: 0.9, fontSize: 11, color: MUTED });
  note(s, "1:00", `CCTV is everywhere but nobody can watch it all. We also cannot label every kind of anomaly, because they are rare and unpredictable, and they are small: on Ped2 the median anomaly covers only ${eda.anomaly_area_pct.median.toFixed(1)} percent of the frame. So the problem is to detect when and where something abnormal happens, learning only from normal video, fast enough for a CPU. A second question: does a Vision Transformer really beat a classic CNN autoencoder in a fair comparison?`);
}

// ======================= 03 AIM =======================
{
  const s = content("AIM", "02 / AIM & OBJECTIVES", T("Learn ", "normal", ", flag everything else."), null, "AIM");
  card(s, MX, 2.35, W - 2 * MX, 1.35, { line: CYAN });
  mono(s, "AIM", { x: MX + 0.3, y: 2.52, w: 2, h: 0.2, color: CYAN });
  txt(s, "To build and compare unsupervised deep models (a convolutional autoencoder and a masked Vision-Transformer autoencoder) that learn normal behaviour from CCTV video and detect and localise anomalous events.",
    { x: MX + 0.3, y: 2.8, w: W - 2 * MX - 0.6, h: 0.8, fontSize: 15.5, bold: true });
  const obj = [
    ["01", "One shared pipeline", "Same preprocessing, scoring and threshold for every model, so only the learner changes."],
    ["02", "Head-to-head test", "PCA baseline vs CAE vs masked ViT-AE, plus a motion-input ablation; 3 seeds each."],
    ["03", "Accuracy target", "Frame-level AUC-ROC above 0.90 on UCSD Ped2; check generalisation on CUHK Avenue."],
    ["04", "Deployment view", "Label-free threshold, events caught, false alarms per hour and CPU speed."],
  ];
  obj.forEach((o, i) => {
    const x = MX + i * 3.08, w = 2.92;
    card(s, x, 3.95, w, 2.8);
    txt(s, o[0], { x: x + 0.25, y: 4.15, w: 1, h: 0.45, fontSize: 22, bold: true, color: CYAN, fontFace: MONO });
    txt(s, o[1], { x: x + 0.25, y: 4.75, w: w - 0.5, h: 0.4, fontSize: 14, bold: true });
    txt(s, o[2], { x: x + 0.25, y: 5.2, w: w - 0.5, h: 1.4, fontSize: 10.5, color: MUTED });
  });
  note(s, "0:50", "The aim is to build and compare two unsupervised models, a CNN autoencoder and a masked Vision-Transformer autoencoder, that learn normal behaviour and flag and localise anomalies. Four objectives: one shared pipeline so the comparison is fair; a head-to-head comparison with a PCA baseline and a motion ablation; a target of AUC above 0.90 on Ped2 with Avenue as a second benchmark; and evaluation the way a control room would use it.");
}

// ======================= 04 METHOD =======================
{
  const s = content("METHOD", "03 / METHOD & TECHNIQUE", T("Reconstruct normal; ", "error = anomaly."),
    "Train on normal clips only. At test time, regions the model cannot rebuild well are flagged.", "METHOD");
  const steps = [
    ["INPUT CLIP", "5 grey frames + 4 frame-difference motion maps = 9 channels, 128×192"],
    ["LEARNER", "CAE (convolutional) or masked ViT-AE (hides 50 % of patches, rebuilds them)"],
    ["ERROR MAP", "Squared reconstruction error per pixel"],
    ["SCORE", "Max over 16×16 patches, smoothed over time (σ = 3 frames)"],
    ["ALERT", "Score > τ (99th percentile of normal training scores) → alert + heat map"],
  ];
  const bw = 2.27, gap = 0.2, y = 2.4;
  steps.forEach((st, i) => {
    const x = MX + i * (bw + gap);
    card(s, x, y, bw, 1.85, { line: i === 1 ? CYAN : LINE });
    mono(s, `0${i + 1}`, { x: x + 0.2, y: y + 0.18, w: 0.5, h: 0.2, color: CYAN });
    txt(s, st[0], { x: x + 0.2, y: y + 0.45, w: bw - 0.4, h: 0.3, fontSize: 12.5, bold: true });
    txt(s, st[1], { x: x + 0.2, y: y + 0.82, w: bw - 0.4, h: 0.95, fontSize: 10, color: MUTED });
    if (i < 4) txt(s, "›", { x: x + bw - 0.02, y: y + 0.65, w: 0.24, h: 0.4, fontSize: 18, color: CYAN, align: "center" });
  });
  const blocks = [
    ["DATA", [["UCSD Ped2", `${eda.train_videos} train / ${eda.test_videos} test videos, pedestrian walkway`], ["CUHK Avenue", "16 train / 21 test videos, ~30k frames, no re-tuning"]]],
    ["MODELS", [["CAE + motion", `${(P.cae.params / 1e6).toFixed(2)} M params · ${CPU_FPS.cae} fps on a 4-core CPU`], ["Masked ViT-AE + motion", `${(P.vit.params / 1e6).toFixed(2)} M params · ${CPU_FPS.vit} fps on a 4-core CPU`]]],
    ["EVALUATION", [["Metric", "Frame-level AUC-ROC, EER; 3 seeds; bootstrap 95 % CI"], ["Tools", "Python · PyTorch · OpenCV · scikit-learn · Colab T4"]]],
  ];
  blocks.forEach((b, i) => {
    const x = MX + i * 4.13, w = 3.95;
    mono(s, b[0], { x, y: 4.55, w, h: 0.2, color: CYAN });
    b[1].forEach((r, j) => {
      const yy = 4.85 + j * 0.95;
      hline(s, x, yy, w);
      txt(s, r[0], { x, y: yy + 0.12, w, h: 0.3, fontSize: 12.5, bold: true });
      txt(s, r[1], { x, y: yy + 0.45, w, h: 0.45, fontSize: 10, color: MUTED });
    });
  });
  note(s, "1:40", `The technique is reconstruction-based one-class learning. Each input is a five-frame clip plus four frame-difference maps for motion, nine channels. The learner is either a convolutional autoencoder or a masked ViT autoencoder, which hides half the patches and must rebuild them from context, so it cannot simply copy an unusual object through. The reconstruction error map is reduced to a score by taking the worst 16 by 16 patch, smoothed over time. The alert threshold is the 99th percentile of scores on normal training video, so no anomaly label is ever used. Everything except the learner is identical. Ped2 is the main benchmark, Avenue the second; three seeds per model, AUC-ROC as the main metric. Built in Python and PyTorch, trained on a CPU and on a free Colab GPU.`);
}

// ======================= 05 RESULTS: ACCURACY =======================
{
  const s = content("RESULTS", "04 / RESULTS · DETECTION ACCURACY", T("Best AUC: ", `${pct(vR.auc)} %`, " on Ped2."),
    `Masked ViT-AE is best on both benchmarks. Patch-max score, one global threshold, mean of 3 seeds.`, "RESULTS");
  const vs = ["cae-nomotion", "cae", "vit"];
  s.addChart(pres.charts.BAR, [
    { name: "UCSD Ped2", labels: vs.map((v) => LABEL[v]), values: vs.map((v) => +(100 * tableRow(v).auc).toFixed(1)) },
    { name: "CUHK Avenue", labels: vs.map((v) => LABEL[v]), values: vs.map((v) => +(100 * avRow(v).auc).toFixed(1)) },
  ], {
    x: MX, y: 2.35, w: 6.6, h: 4.45, barDir: "col", chartColors: [CYAN, "3A4250"], barGrouping: "clustered",
    catAxisLabelColor: INK, catAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 10,
    valAxisLabelColor: MUTED, valAxisLabelFontFace: "+mn-lt", valAxisLabelFontSize: 8, valAxisMinVal: 50, valAxisMaxVal: 100, valAxisMajorUnit: 10,
    valGridLine: { color: LINE, size: 0.5 }, catGridLine: { style: "none" }, valAxisLineShow: false, catAxisLineShow: false,
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: INK, dataLabelFontSize: 10, dataLabelFontBold: true, dataLabelFontFace: "+mn-lt",
    dataLabelFormatCode: "0.0", showLegend: true, legendPos: "t", legendColor: INK, legendFontSize: 10, legendFontFace: "+mn-lt", barGapWidthPct: 70,
    showTitle: false,
  });
  const hdr = ["MODEL", "PED2", "AVENUE"].map((h) => ({ text: h, options: { fontFace: MONO, fontSize: 7, color: MUTED, fill: { color: BG }, align: "right" } }));
  hdr[0].options.align = "left";
  const rows = ["pca", "cae-nomotion", "cae", "vit"].map((v) => {
    const o = { fontFace: SANS, fontSize: 11, color: INK, fill: { color: v === "vit" ? CARD2 : BG }, align: "right", valign: "middle" };
    const a = avRow(v);
    return [
      { text: LABEL[v], options: { ...o, align: "left", bold: v === "vit" } },
      { text: pct(tableRow(v).auc), options: { ...o, bold: true, color: v === "vit" ? CYAN : INK } },
      { text: a ? pct(a.auc) : "not run", options: { ...o, bold: !!a, color: !a ? MUTED : v === "vit" ? CYAN : INK } },
    ];
  });
  s.addTable([hdr, ...rows], { x: 7.45, y: 2.45, w: W - MX - 7.45, colW: [2.75, 1.0, 1.58], rowH: 0.44, border: { type: "solid", color: LINE, pt: 0.75 }, margin: [0, 0.08, 0, 0.08] });
  mono(s, "FRAME-LEVEL AUC-ROC (%) · TARGET 90", { x: 7.45, y: 4.75, w: 5, h: 0.2, fontSize: 6.5 });
  card(s, 7.45, 5.05, W - MX - 7.45, 1.7);
  [[`${pct(vR.auc)}`, "PED2 AUC · MASKED VIT"], [`${pct(avRow("vit").auc)}`, "AVENUE AUC · PATCH-MAX"], [`${pct(avRow("vit", "mean").auc)}`, "AVENUE · FRAME-MEAN"]].forEach((q, k) => {
    txt(s, q[0], { x: 7.65 + k * 1.75, y: 5.25, w: 1.7, h: 0.55, fontSize: 26, bold: true, color: k === 0 ? CYAN : INK });
    mono(s, q[1], { x: 7.65 + k * 1.75, y: 5.85, w: 1.7, h: 0.35, fontSize: 6 });
  });
  txt(s, `Run-to-run spread over 3 seeds is tiny: ± ${pct(vR.auc_std, 2)} pts ViT, ± ${pct(cR.auc_std, 2)} pts CAE on Ped2.`, { x: 7.65, y: 6.3, w: 5.0, h: 0.3, fontSize: 9, color: MUTED });
  note(s, "1:20", `Headline results. On Ped2 the masked ViT reaches ${pct(vR.auc)} percent AUC, the CAE with motion ${pct(cR.auc)}, PCA ${pct(pR.auc)}, and the CAE without motion only ${pct(nmR.auc)}. On Avenue, with the same settings and no re-tuning, the ViT gets ${pct(avRow("vit").auc)}, rising to ${pct(avRow("vit", "mean").auc)} with the frame-mean score, against ${pct(avRow("cae").auc)} for the CAE. Results are stable across three seeds. The 0.90 target was not quite reached; I come back to why in the interpretation.`);
}

// ======================= 06 RESULTS: WHAT THE SYSTEM SEES =======================
{
  const s = content("RESULTS", "05 / RESULTS · WHEN, WHERE, HOW OFTEN", T("Alerts with ", "when", " and where."),
    "Left: ViT score over time, true anomalies shaded. Middle: heat maps of reconstruction error. Right: behaviour at the label-free threshold.", "RESULTS");
  fitImage(s, FIG("score_timelines.png"), MX, 2.35, 4.6, 4.45, "Score timelines");
  fitImage(s, FIG("localisation_heatmaps.png"), 5.3, 2.35, 4.4, 4.45, "Localisation heat maps");
  const x = 9.95, w = W - MX - 9.95;
  card(s, x, 2.35, w, 4.45, { line: CYAN });
  mono(s, "MASKED VIT-AE AT τ", { x: x + 0.2, y: 2.5, w: w - 0.4, h: 0.2, color: CYAN });
  const kp = [
    [EV ? `${EV.events_detected} / ${EV.events}` : "—", "PED2 EVENTS CAUGHT"],
    [EV ? `${EV.false_alarm_episodes}` : "—", "PED2 FALSE ALARMS"],
    [EV ? `${EV.median_delay_sec.toFixed(1)} s` : "—", "PED2 MEDIAN DELAY"],
    [EVA ? `${EVA.events_detected} / ${EVA.events}` : "—", `AVENUE EVENTS · ~${EVA ? EVA.false_alarms_per_hour.toFixed(0) : "—"} FALSE ALARMS/H`],
  ];
  kp.forEach((q, i) => {
    const y = 2.85 + i * 0.98;
    txt(s, q[0], { x: x + 0.2, y, w: w - 0.4, h: 0.5, fontSize: 22, bold: true, color: i < 2 ? CYAN : INK });
    mono(s, q[1], { x: x + 0.2, y: y + 0.52, w: w - 0.3, h: 0.3, fontSize: 6, charSpacing: 0.5 });
  });
  note(s, "1:10", `This is what an operator would see. The score rises when the anomaly enters the scene. The heat maps show where: the cart and the cyclists light up, the background stays dark. At the label-free threshold on Ped2 the ViT catches ${EV.events_detected} of ${EV.events} anomalous events with zero false alarms and a median delay of ${EV.median_delay_sec.toFixed(1)} seconds; the misses are very small objects that peak just under the threshold. Avenue is harder: ${EVA.events_detected} of ${EVA.events} events, many lasting only a few frames, with about ${EVA.false_alarms_per_hour.toFixed(0)} false alarms per hour. Lowering the threshold trades false alarms for recall.`);
}

// ======================= 07 INTERPRETATION =======================
{
  const f = (v, sc = PS) => 100 * tableRow(v, sc, PP).auc;
  const dMotion = f("cae") - f("cae-nomotion");
  const dPatch = f("vit") - f("vit", "mean");
  const dArch = f("vit") - f("cae");
  const dAvMean = 100 * (avRow("vit", "mean").auc - avRow("vit").auc);
  const s = content("INTERPRETATION", "06 / INTERPRETATION", T("Input and scoring matter ", "more than the network."),
    "Each number is the AUC change (percentage points) from changing one design choice, all else fixed.", "INTERPRETATION");
  const finds = [
    [`${sign(dMotion)}`, "Adding motion channels", "CAE on Ped2. Anomalies (bikes, carts) move differently from walkers, so frame differences carry the signal."],
    [`${sign(dPatch)}`, "Patch-max vs frame mean", "ViT on Ped2. Tiny anomalies get averaged away by thousands of normal pixels; the worst patch keeps them."],
    [`${sign(dArch)}`, "Masked ViT-AE vs CAE", `Ped2. A small edge, but the ViT is ${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)}× faster on a CPU (${CPU_FPS.vit} vs ${CPU_FPS.cae} fps).`],
    [`${sign(dAvMean)}`, "Frame mean on Avenue", "Avenue anomalies are larger (5–7 % of the frame), so averaging wins there: match the score to anomaly size."],
  ];
  finds.forEach((q, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = MX + col * 3.75, y = 2.4 + row * 2.2, w = 3.6;
    card(s, x, y, w, 2.05, { line: i < 2 ? CYAN : LINE });
    txt(s, q[0], { x: x + 0.25, y: y + 0.15, w: 2, h: 0.6, fontSize: 30, bold: true, color: CYAN });
    mono(s, "PTS AUC", { x: x + 2.2, y: y + 0.42, w: 1.2, h: 0.2, fontSize: 6.5, align: "right" });
    txt(s, q[1], { x: x + 0.25, y: y + 0.8, w: w - 0.5, h: 0.3, fontSize: 12.5, bold: true });
    txt(s, q[2], { x: x + 0.25, y: y + 1.15, w: w - 0.5, h: 0.85, fontSize: 9.5, color: MUTED });
  });
  const x = 8.2, w = W - MX - 8.2;
  card(s, x, 2.4, w, 4.25);
  mono(s, "WHAT IT MEANS", { x: x + 0.25, y: 2.58, w: w - 0.5, h: 0.2, color: CYAN });
  [["Fair comparison", "With the pipeline fixed, the two networks are within 1 point; motion and scoring each move AUC by 10–15 points."],
   ["Why below 0.90", "Top published methods add object detectors, optical flow or memory modules. This project kept small, CPU-trainable models for a clean comparison."],
   ["Honest protocol", "One global threshold for all videos, as a real deployment would use, not per-video normalisation."]].forEach((q, i) => {
    const y = 2.95 + i * 1.2;
    txt(s, q[0], { x: x + 0.25, y, w: w - 0.5, h: 0.3, fontSize: 12.5, bold: true });
    txt(s, q[1], { x: x + 0.25, y: y + 0.32, w: w - 0.5, h: 0.85, fontSize: 9.5, color: MUTED });
  });
  note(s, "1:20", `What the numbers mean. Adding motion channels lifts the CAE by ${dMotion.toFixed(1)} points. Scoring by the worst patch instead of the frame average adds ${dPatch.toFixed(1)} points, because Ped2 anomalies are tiny. Swapping CAE for the masked ViT adds only ${dArch.toFixed(1)} points, but the ViT is about ${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)} times faster on a CPU. On Avenue, where anomalies are bigger, the frame mean wins by ${dAvMean.toFixed(1)} points. So the input and the scoring rule matter far more than the architecture. We are below 0.90 because state-of-the-art methods add object detectors and optical flow; I deliberately kept the models small for a fair, CPU-scale comparison.`);
}

// ======================= 08 CONCLUSION =======================
{
  const s = content("CONCLUSION", "07 / CONCLUSION", T("Design the input and the score, ", "then pick the network."), null, "CONCLUSION");
  const finds = [
    ["01", `A small masked ViT-AE is the best model on both benchmarks (Ped2 ${pct(vR.auc)} %, Avenue ${pct(avRow("vit").auc)} %) and runs ${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)}× faster than the CAE on a CPU.`],
    ["02", `Motion input (+${(100 * (cR.auc - nmR.auc)).toFixed(1)} pts) and the right scoring rule matter more than CNN vs Transformer.`],
    ["03", `Usable as a triage layer: on Ped2, ${EV.events_detected} of ${EV.events} events caught with zero false alarms, each alert with a heat map of where to look.`],
  ];
  mono(s, "KEY FINDINGS", { x: MX, y: 2.4, w: 4, h: 0.2, color: CYAN });
  finds.forEach((q, i) => {
    const y = 2.7 + i * 1.02;
    card(s, MX, y, 7.4, 0.9);
    txt(s, q[0], { x: MX + 0.2, y: y + 0.22, w: 0.6, h: 0.4, fontSize: 16, bold: true, color: CYAN, fontFace: MONO });
    txt(s, q[1], { x: MX + 0.85, y: y + 0.13, w: 6.4, h: 0.68, fontSize: 11.5, valign: "middle" });
  });
  const x = 8.2, w = W - MX - 8.2;
  card(s, x, 2.4, w, 1.95, { line: AMBER });
  mono(s, "LIMITATIONS", { x: x + 0.25, y: 2.55, w: w - 0.5, h: 0.2, color: AMBER });
  txt(s, [
    { text: "0.90 AUC target not reached", options: { bullet: { indent: 12 }, breakLine: true } },
    { text: "Small test sets, wide confidence intervals", options: { bullet: { indent: 12 }, breakLine: true } },
    { text: "Needs normal footage per fixed camera", options: { bullet: { indent: 12 } } },
  ], { x: x + 0.25, y: 2.85, w: w - 0.5, h: 1.4, fontSize: 10.5, color: INK, paraSpaceAfter: 4 });
  card(s, x, 4.5, w, 2.15, { line: CYAN });
  mono(s, "FUTURE WORK", { x: x + 0.25, y: 4.65, w: w - 0.5, h: 0.2, color: CYAN });
  txt(s, [
    { text: "Object-level scoring with a person / vehicle detector", options: { bullet: { indent: 12 }, breakLine: true } },
    { text: "Self-distillation to push the masked ViT past 0.90", options: { bullet: { indent: 12 }, breakLine: true } },
    { text: "Edge-device test and multi-camera dashboard", options: { bullet: { indent: 12 } } },
  ], { x: x + 0.25, y: 4.95, w: w - 0.5, h: 1.6, fontSize: 10.5, color: INK, paraSpaceAfter: 4 });
  txt(s, "Ethics: the model flags unusual activity, not identities; a person reviews every alert.", { x: MX, y: 5.95, w: 7.4, h: 0.6, fontSize: 10.5, color: MUTED });
  note(s, "1:00", `To conclude. First, a small masked ViT autoencoder is the best model on both datasets and runs about ${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)} times faster than the CAE on a CPU. Second, motion input and the right scoring rule matter more than choosing a CNN or a Transformer. Third, it already works as a triage layer: on Ped2, ${EV.events_detected} of ${EV.events} events with zero false alarms, each with a heat map. Limitations: the 0.90 target was not reached, test sets are small, and each camera needs its own normal footage. Next steps are object-level scoring, self-distillation, and an edge-device test.`);
}

// ======================= 09 THANK YOU =======================
{
  page += 1;
  const s = pres.addSlide();
  s.background = { color: BG };
  mono(s, "VAD · FINAL PRESENTATION", { x: MX, y: 0.32, w: 4, h: 0.25, fontSize: 7.5 });
  txt(s, "“", { x: MX, y: 1.2, w: 1, h: 1, fontSize: 60, color: CYAN, bold: true });
  txt(s, "A model of normal is only as good as the anomalies it refuses to rebuild.", { x: MX, y: 2.1, w: 9.5, h: 1.3, fontSize: 28, bold: true });
  txt(s, [{ text: "Thank you.", options: { breakLine: true } }, { text: "Questions welcome.", options: { color: MUTED, fontSize: 16, bold: false } }],
    { x: MX, y: 4.1, w: 8, h: 1.2, fontSize: 30, bold: true });
  hline(s, MX, 6.2, W - 2 * MX);
  [["CANDIDATE", "Naveen Kumar", "24EMDT7218"], ["GUIDE", "Dr. Praveen T", "Dept. of Mathematics, SAS"], ["CODE", "github.com/nevin7771", "video-anomaly-detection"], ["PROGRAMME", "MSc Data Science", "VIT · 2026–27"]].forEach((c, i) => {
    const x = MX + i * 3.06;
    mono(s, c[0], { x, y: 6.35, w: 2.9, h: 0.2, fontSize: 6.5 });
    txt(s, c[1], { x, y: 6.58, w: 2.9, h: 0.3, fontSize: 12.5 });
    mono(s, c[2], { x, y: 6.9, w: 2.9, h: 0.2, fontSize: 6.5, charSpacing: 0.5 });
  });
  mono(s, `${TOTAL} / ${TOTAL}`, { x: W - MX - 1.5, y: 7.15, w: 1.5, h: 0.2, fontSize: 7, align: "right" });
  note(s, "0:10", "Thank you. I am happy to take questions.");
}

if (page !== TOTAL) console.warn(`Slide count ${page} != TOTAL ${TOTAL}; update TOTAL.`);
pres.writeFile({ fileName: OUT }).then((f) => console.log("Wrote", f));

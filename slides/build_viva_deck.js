// Builds the Final Viva deck from the latest results (Ped2 + CUHK Avenue + error analysis).
//   cd slides && npm install pptxgenjs@3.12.0 && node build_viva_deck.js
// Avenue / error-analysis slides show a "pending" card if their results files are missing.
// Reads ../results/metrics/*.json and ../results/figures/dark/*.png
// (render dark figures with: VAD_THEME=dark python scripts/eda.py && VAD_THEME=dark python scripts/evaluate.py)
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const OUT = process.argv[2] || path.join(ROOT, "slides", "Video_Anomaly_Detection_Final_Viva.pptx");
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
pres.title = "Video Anomaly Detection for Intelligent Surveillance — Final Viva";
pres.theme = { headFontFace: SANS, bodyFontFace: SANS };

let TOTAL = 20;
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

// Standard content slide chrome. rubric = [criterion, marks]
function content(section, kicker, titleRuns, subtitle, rubric) {
  page += 1;
  const s = pres.addSlide();
  s.background = { color: BG };
  mono(s, [
    { text: "VAD · FINAL VIVA  /  ", options: { color: MUTED } },
    { text: section, options: { color: CYAN } },
  ], { x: MX, y: 0.32, w: 7, h: 0.25, fontSize: 7.5 });
  s.addShape(pres.shapes.OVAL, { x: W - MX - 2.25, y: 0.385, w: 0.07, h: 0.07, fill: { color: CYAN }, line: { color: CYAN } });
  mono(s, "REC · CAM-02 · 27.11.2026", { x: W - MX - 2.1, y: 0.32, w: 2.1, h: 0.25, fontSize: 7.5, align: "right" });
  mono(s, kicker, { x: MX, y: 0.82, w: 8, h: 0.25, color: CYAN });
  txt(s, titleRuns, { x: MX, y: 1.05, w: subtitle ? 7.6 : 12.2, h: 1.15, fontSize: 30, bold: true, valign: "top", paraSpaceAfter: 0, lineSpacingMultiple: 0.95 });
  if (subtitle) txt(s, subtitle, { x: 8.45, y: 1.2, w: W - MX - 8.45, h: 0.95, fontSize: 11.5, color: MUTED, align: "right", valign: "bottom" });
  hline(s, MX, 7.0, W - 2 * MX);
  if (rubric) {
    mono(s, [
      { text: "RUBRIC  ·  ", options: { color: MUTED } },
      { text: rubric[0].toUpperCase(), options: { color: CYAN } },
      { text: `  ·  ${rubric[1]} MARKS`, options: { color: MUTED } },
    ], { x: MX, y: 7.1, w: 8, h: 0.22, fontSize: 7 });
  }
  mono(s, `${String(page).padStart(2, "0")} / ${TOTAL}`, { x: W - MX - 1.5, y: 7.1, w: 1.5, h: 0.22, fontSize: 7, align: "right" });
  return s;
}
const T = (a, hl, b = "") => [{ text: a }, { text: hl, options: { color: CYAN } }, { text: b }];

// ======================= 01 COVER =======================
{
  page += 1;
  const s = pres.addSlide();
  s.background = { color: BG };
  mono(s, [
    { text: "MSC DATA SCIENCE  /  2026–27 BATCH  /  ", options: { color: CYAN } },
    { text: "FINAL VIVA-VOCE", options: { color: MUTED } },
  ], { x: MX, y: 0.5, w: 7, h: 0.25, fontSize: 7.5 });
  s.addShape(pres.shapes.OVAL, { x: W - MX - 2.25, y: 0.565, w: 0.07, h: 0.07, fill: { color: CYAN }, line: { color: CYAN } });
  mono(s, "REC · CAM-02 · 27.11.2026", { x: W - MX - 2.1, y: 0.5, w: 2.1, h: 0.25, fontSize: 7.5, align: "right" });
  mono(s, `01 / ${TOTAL} · COVER`, { x: MX, y: 1.55, w: 4, h: 0.25 });
  txt(s, [
    { text: "Video Anomaly", options: { breakLine: true } },
    { text: "Detection for", options: { breakLine: true } },
    { text: "Intelligent Surveillance.", options: { color: CYAN } },
  ], { x: MX, y: 1.8, w: 7.0, h: 2.45, fontSize: 40, bold: true, lineSpacingMultiple: 0.92 });
  txt(s, "Unsupervised detection of abnormal events in CCTV video: a convolutional and a masked-transformer autoencoder compared in one pipeline on UCSD Ped2 and CUHK Avenue.",
    { x: MX, y: 4.4, w: 6.4, h: 0.9, fontSize: 13, color: MUTED });
  s.addShape(pres.shapes.RECTANGLE, { x: MX, y: 5.45, w: 1.65, h: 0.34, fill: { color: BG }, line: { color: CYAN, width: 0.75 } });
  mono(s, "FINAL VIVA", { x: MX, y: 5.45, w: 1.65, h: 0.34, color: CYAN, align: "center", valign: "middle", fontSize: 8 });
  mono(s, "27 — 29 NOVEMBER 2026", { x: MX + 1.8, y: 5.45, w: 3, h: 0.34, valign: "middle", fontSize: 8 });

  // Camera frame with real heat-map crop
  const fx = 7.65, fy = 1.75, fw = 5.13, fh = 3.6;
  s.addShape(pres.shapes.RECTANGLE, { x: fx, y: fy, w: fw, h: fh, fill: { color: "0B0E12" }, line: { color: CYAN, width: 1 } });
  fitImage(s, FIG("cover_frame.png"), fx + 0.12, fy + 0.35, fw - 0.24, fh - 0.7, "Cover heat-map frame");
  mono(s, "CAM-02 · UCSD PED2 · TEST004", { x: fx + 0.12, y: fy + 0.08, w: 3, h: 0.22, fontSize: 7, color: MUTED });
  mono(s, "LIVE", { x: fx + fw - 1.1, y: fy + 0.08, w: 1, h: 0.22, fontSize: 7, color: CYAN, align: "right" });
  mono(s, `${LABEL[bestDeep].toUpperCase()} · RECONSTRUCTION ERROR`, { x: fx + 0.12, y: fy + fh - 0.3, w: 4.2, h: 0.22, fontSize: 7, color: MUTED });
  mono(s, `AUC ${pct(tableRow(bestDeep).auc)}`, { x: fx + fw - 1.6, y: fy + fh - 0.3, w: 1.5, h: 0.22, fontSize: 7, color: CYAN, align: "right" });

  hline(s, MX, 6.2, W - 2 * MX);
  const cols = [["SUBMITTED BY", "Naveen Kumar", "Reg. No. — 24EMDT7218"], ["PROGRAMME", "MSc Data Science", "VIT · 2026–27"],
    ["GUIDE", "Dr. Praveen T", "Asst. Prof. Gr. 2 · Dept. of Mathematics, SAS"], ["VIVA-VOCE", "27 — 29 Nov 2026", "Guide + HoD · 50 marks"]];
  cols.forEach((c, i) => {
    const x = MX + i * 3.06;
    mono(s, c[0], { x, y: 6.35, w: 2.9, h: 0.2, fontSize: 6.5 });
    txt(s, c[1], { x, y: 6.58, w: 2.9, h: 0.3, fontSize: 12.5 });
    mono(s, c[2], { x, y: 6.9, w: 2.9, h: 0.2, fontSize: 6.5, charSpacing: 0.5 });
  });
  mono(s, `01 / ${TOTAL}`, { x: W - MX - 1.5, y: 7.15, w: 1.5, h: 0.2, fontSize: 7, align: "right" });
}

// ======================= 02 AGENDA =======================
{
  const s = content("AGENDA", "02 / ROADMAP · MAPPED TO THE VIVA RUBRIC", T("Four criteria, ", "one story."),
    "Every slide's footer names the criterion it evidences. 50 marks: guide 25 + HoD 25.", null);
  const rows = [
    ["01", "Depth of Analysis & Use of Tools", "EDA-driven design · controlled experiment · statistics · Python / PyTorch / Colab", "04 – 09, 11", "15"],
    ["02", "Findings & Conclusions", "Ped2 + Avenue results · ablations · error analysis · objectives met", "10, 12 – 14, 16, 18", "10"],
    ["03", "Innovation & Implications", "Three contributions · CPU-real-time masked ViT · deployment numbers", "03, 05, 15", "10"],
    ["04", "Presentation & Defense", "One message per slide · honest limits · reproducible code", "all · 17", "15"],
  ];
  mono(s, "#", { x: MX, y: 2.45, w: 0.5, h: 0.2, fontSize: 7 });
  mono(s, "CRITERION", { x: 1.25, y: 2.45, w: 5, h: 0.2, fontSize: 7 });
  mono(s, "EVIDENCE", { x: 6.1, y: 2.45, w: 4.5, h: 0.2, fontSize: 7 });
  mono(s, "SLIDES", { x: 10.6, y: 2.45, w: 1.2, h: 0.2, fontSize: 7 });
  mono(s, "MARKS", { x: 11.75, y: 2.45, w: 1.03, h: 0.2, fontSize: 7, align: "right" });
  rows.forEach((r, i) => {
    const y = 2.72 + i * 0.95;
    hline(s, MX, y, W - 2 * MX);
    txt(s, r[0], { x: MX, y: y + 0.3, w: 0.5, h: 0.3, fontSize: 13, color: MUTED });
    txt(s, r[1], { x: 1.25, y: y + 0.28, w: 4.8, h: 0.35, fontSize: 16, bold: true });
    txt(s, r[2], { x: 6.1, y: y + 0.24, w: 4.4, h: 0.5, fontSize: 10.5, color: MUTED });
    txt(s, r[3], { x: 10.6, y: y + 0.3, w: 1.2, h: 0.3, fontSize: 11, fontFace: MONO, color: CYAN });
    txt(s, r[4], { x: 11.75, y: y + 0.25, w: 1.03, h: 0.4, fontSize: 20, bold: true, align: "right" });
  });
  hline(s, MX, 2.72 + 4 * 0.95, W - 2 * MX);
  mono(s, "TOTAL · 50 MARKS", { x: W - MX - 3, y: 2.72 + 4 * 0.95 + 0.08, w: 3, h: 0.2, align: "right", color: CYAN });
}

// ======================= 03 PROBLEM + CONTRIBUTIONS =======================
{
  const vR = tableRow("vit"), cR = tableRow("cae");
  const s = content("PROBLEM & CONTRIBUTIONS", "03 / WHY THIS MATTERS · WHAT IS NEW", T("Cameras record everything. ", "Nobody watches."),
    "Operator attention drops after ~20 minutes and one operator covers dozens of feeds, so most incidents are found after the fact.",
    ["Innovation & Implications", 10]);
  card(s, MX, 2.45, 4.0, 4.3);
  mono(s, "THE INDUSTRY PROBLEM", { x: MX + 0.25, y: 2.62, w: 3.5, h: 0.2, color: CYAN });
  [["Scale", "Smart-city, campus, metro and warehouse CCTV produce far more video than people can watch."],
   ["No labels", "Anomalies are rare and unpredictable, so a supervised classifier cannot be trained for every kind."],
   ["Need", "A triage layer that learns 'normal' per camera and raises an alert with when and where to look."]].forEach((q, i) => {
    const y = 3.0 + i * 1.2;
    txt(s, q[0], { x: MX + 0.25, y, w: 3.5, h: 0.3, fontSize: 13, bold: true });
    txt(s, q[1], { x: MX + 0.25, y: y + 0.33, w: 3.5, h: 0.75, fontSize: 10, color: MUTED });
  });
  mono(s, "THREE CONTRIBUTIONS OF THIS PROJECT", { x: 4.8, y: 2.45, w: 6, h: 0.2, fontSize: 7 });
  const c = [
    ["01", "Controlled CAE vs masked ViT-AE comparison", `Same data, input, scoring and threshold; only the learner changes. 3 seeds, bootstrap CIs, significance tests. ViT best on both benchmarks: Ped2 ${pct(vR.auc)} vs ${pct(cR.auc)} %${AV ? `, Avenue ${pct(avAuc("vit"))} vs ${pct(avAuc("cae"))} %` : ""}.`],
    ["02", "Input and scoring matter more than architecture", "Motion channels and patch-max scoring each add 10–15 AUC points; the two networks differ by under 1 point."],
    ["03", "Deployment-oriented evaluation", `Global protocol, a label-free threshold, false alarms per hour, and a masked ViT that scores ${CPU_FPS.vit} fps on a laptop CPU (${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)}× the CAE).`],
  ];
  c.forEach((q, i) => {
    const y = 2.75 + i * 1.33;
    card(s, 4.8, y, W - MX - 4.8, 1.18, { line: i === 0 ? CYAN : LINE });
    txt(s, q[0], { x: 5.0, y: y + 0.18, w: 0.6, h: 0.4, fontSize: 18, bold: true, color: CYAN, fontFace: MONO });
    txt(s, q[1], { x: 5.7, y: y + 0.15, w: 6.9, h: 0.35, fontSize: 14, bold: true });
    txt(s, q[2], { x: 5.7, y: y + 0.52, w: 6.9, h: 0.6, fontSize: 10, color: MUTED });
  });
}

// ======================= 04 CONCEPTUAL FRAMEWORK =======================
{
  const s = content("BACKGROUND", "04 / THEORETICAL BACKGROUND", T("Anomaly = what a model of ", "normal", " cannot explain."),
    "One-class novelty detection (Chandola et al., 2009; Pang et al., 2021): learn p(x | normal) from normal footage only, score deviations.",
    ["Depth of Analysis & Use of Tools", 15]);
  const steps = [
    ["NORMAL-ONLY VIDEO", "Unlabelled footage of everyday scenes", "Training set"],
    ["REPRESENTATION LEARNER", "CAE / masked ViT-AE learns the normal manifold", "Hasan 2016 · He 2022"],
    ["RECONSTRUCTION ERROR", "‖x − x̂‖² per pixel → error map", "Liu 2018 · Gong 2019"],
    ["ANOMALY SCORE s(t)", "Patch-max, temporally smoothed", "Ramachandra 2022"],
    ["DECISION + LOCATION", "s(t) > τ → alert + heat map", "Sabokrou 2018"],
  ];
  const bw = 2.27, gap = 0.2, y = 2.55;
  steps.forEach((st, i) => {
    const x = MX + i * (bw + gap);
    card(s, x, y, bw, 1.75, { line: i === 1 ? CYAN : LINE });
    mono(s, `0${i + 1}`, { x: x + 0.2, y: y + 0.18, w: 0.5, h: 0.2, color: CYAN });
    txt(s, st[0], { x: x + 0.2, y: y + 0.45, w: bw - 0.4, h: 0.45, fontSize: 11.5, bold: true });
    txt(s, st[1], { x: x + 0.2, y: y + 0.92, w: bw - 0.4, h: 0.55, fontSize: 10, color: MUTED });
    mono(s, st[2], { x: x + 0.2, y: y + 1.45, w: bw - 0.3, h: 0.2, fontSize: 6.5, charSpacing: 0.5 });
    if (i < 4) txt(s, "›", { x: x + bw - 0.02, y: y + 0.6, w: 0.24, h: 0.4, fontSize: 18, color: CYAN, align: "center" });
  });
  mono(s, "THREE DESIGN QUESTIONS THAT ORGANISE THE LITERATURE — AND THIS PROJECT'S ANSWER", { x: MX, y: 4.6, w: 10, h: 0.2, fontSize: 7 });
  const qs = [
    ["What signal?", "Appearance · optical flow · objects · scene graphs", "Appearance + frame-difference motion"],
    ["Which learner?", "Sparse coding · CAE · ConvLSTM · GAN · memory-AE · transformers", "CAE vs masked ViT-AE, same pipeline"],
    ["How to decide?", "Global τ · per-video normalisation · patch / object level", "Patch-max score, τ from training scores"],
  ];
  qs.forEach((q, i) => {
    const y2 = 4.9 + i * 0.66;
    hline(s, MX, y2, W - 2 * MX);
    txt(s, q[0], { x: MX, y: y2 + 0.18, w: 2.2, h: 0.3, fontSize: 13, bold: true });
    txt(s, q[1], { x: 2.9, y: y2 + 0.2, w: 5.6, h: 0.3, fontSize: 10.5, color: MUTED });
    txt(s, q[2], { x: 8.6, y: y2 + 0.19, w: 4.2, h: 0.3, fontSize: 11.5, color: CYAN });
  });
}

// ======================= 06 COMPARATIVE TABLE + GAPS =======================
{
  const s = content("BACKGROUND", "05 / COMPARATIVE REVIEW & RESEARCH GAPS", T("The field so far — ", "and its gaps."),
    "Published frame-level AUC (%), as reported by each paper. Ped2 is near-saturated; complex interaction anomalies are not.",
    ["Innovation & Implications", 10]);
  const hdr = ["Study", "Venue", "Approach", "Ped2", "Avenue"];
  const rows = [
    ["Hasan et al. 2016", "CVPR", "Conv AE", "90.0", "70.2"],
    ["Luo et al. 2017", "ICME", "ConvLSTM-AE", "88.1", "77.0"],
    ["Liu et al. 2018", "CVPR", "Future-frame prediction", "95.4", "85.1"],
    ["Gong et al. 2019", "ICCV", "Memory-augmented AE", "94.1", "83.3"],
    ["Park et al. 2020", "CVPR", "Memory-guided (MNAD)", "97.0", "88.5"],
    ["Liu et al. 2021", "ICCV", "Hybrid flow (HF²-VAD)", "99.3", "91.1"],
  ];
  const opts = { fontFace: SANS, fontSize: 10.5, color: INK, valign: "middle", margin: [0, 0.08, 0, 0.08] };
  const data = [hdr.map((h) => ({ text: h.toUpperCase(), options: { ...opts, fontFace: MONO, fontSize: 7, color: MUTED, fill: { color: BG } } }))]
    .concat(rows.map((r) => r.map((c, j) => ({ text: c, options: { ...opts, fill: { color: BG }, bold: j >= 3, align: j >= 3 ? "right" : "left", color: j === 0 ? INK : (j >= 3 ? INK : MUTED) } }))));
  s.addTable(data, { x: MX, y: 2.45, w: 7.3, colW: [1.85, 0.9, 2.55, 1.0, 1.0], rowH: 0.42, border: { type: "solid", color: LINE, pt: 0.75 } });
  mono(s, "Values as reported by the original authors; protocols differ slightly between papers.", { x: MX, y: 5.55, w: 7.3, h: 0.3, fontSize: 6.5, charSpacing: 0.3 });

  const gaps = [
    ["Autoencoders generalise too well", "Plain AEs can rebuild anomalies (Gong 2019). Masking is a cheaper remedy than memory — tested here with a masked ViT-AE."],
    ["CNN vs transformer is rarely isolated", "Papers change inputs, losses and data at once. This project fixes the pipeline and swaps only the learner."],
    ["Small anomalies get averaged away", `Ped2 anomalies cover a median ${eda.anomaly_area_pct.median.toFixed(1)} % of the frame — frame-mean error dilutes them.`],
    ["Interaction anomalies are unsolved", "Best ComplexVAD frame AUC ≈ 0.60 (Mumcu 2025): a realistic target there is far below 0.90."],
  ];
  gaps.forEach((g, i) => {
    const y = 2.45 + i * 0.98;
    card(s, 8.15, y, W - MX - 8.15, 0.86);
    mono(s, `GAP 0${i + 1}`, { x: 8.35, y: y + 0.12, w: 1, h: 0.2, color: CYAN, fontSize: 7 });
    txt(s, g[0], { x: 9.25, y: y + 0.09, w: 3.4, h: 0.25, fontSize: 11.5, bold: true });
    txt(s, g[1], { x: 8.35, y: y + 0.38, w: W - MX - 8.55, h: 0.45, fontSize: 9, color: MUTED });
  });
}

// ======================= 07 RESEARCH DESIGN =======================
{
  const s = content("METHOD", "06 / SAMPLING PLAN & EXPERIMENTAL DESIGN", T("A controlled experiment: ", "change one thing at a time."),
    "Same data, same preprocessing, same scoring — only the learner (and, in the ablation, the motion input) changes.",
    ["Depth of Analysis & Use of Tools", 15]);
  const cols = [
    ["SAMPLING PLAN", [
      ["Population", "Fixed-camera pedestrian-walkway CCTV (UCSD Ped2)"],
      ["Training sample", `${eda.train_videos} normal-only videos · ${eda.train_frames.toLocaleString()} frames`],
      ["Test sample", `${eda.test_videos} videos · ${eda.test_frames.toLocaleString()} frames · ${eda.test_anomalous_pct} % anomalous`],
      ["Unit of analysis", "5-frame clip centred on each frame"],
      ["Per epoch", "Random 50 % of clips (adjacent frames are near-duplicates)"],
    ]],
    ["EXPERIMENTAL DESIGN", [
      ["Independent var.", "Learner: PCA · CAE · masked ViT-AE"],
      ["Ablation", "Motion channels on / off (CAE)"],
      ["Controls", "128×192 input, clip length 5, σ = 3 smoothing"],
      ["Replication", "3 random seeds per deep model, mean ± sd"],
      ["Leakage guard", "No anomaly labels touch training or τ"],
    ]],
    ["EVALUATION PROTOCOL", [
      ["Primary metric", "Frame-level AUC-ROC (target > 0.90)"],
      ["Secondary", "EER · PR-AUC · precision / recall at τ"],
      ["Threshold τ", "99th percentile of training (normal) scores"],
      ["Uncertainty", "95 % bootstrap CI, resampling whole videos"],
      ["Significance", "Mann-Whitney U, Cohen's d"],
    ]],
  ];
  const cw = 3.95, gap = 0.18;
  cols.forEach((c, i) => {
    const x = MX + i * (cw + gap);
    card(s, x, 2.45, cw, 4.3, { line: i === 1 ? CYAN : LINE });
    mono(s, c[0], { x: x + 0.25, y: 2.65, w: cw - 0.5, h: 0.2, color: CYAN });
    c[1].forEach((r, j) => {
      const y = 3.0 + j * 0.73;
      hline(s, x + 0.25, y, cw - 0.5);
      txt(s, r[0], { x: x + 0.25, y: y + 0.1, w: cw - 0.5, h: 0.22, fontSize: 9, color: MUTED });
      txt(s, r[1], { x: x + 0.25, y: y + 0.32, w: cw - 0.5, h: 0.38, fontSize: 11 });
    });
  });
}

// ======================= 08 TOOLS + MILESTONES =======================
{
  const s = content("TOOLS", "07 / TOOLS IDENTIFIED & MILESTONES", T("Four months, four gates — ", "all met."),
    "Every workstream closed on schedule; the tools below are the ones actually used in the code.",
    ["Depth of Analysis & Use of Tools", 15]);
  // Gantt: Aug 1 -> Nov 30
  const gx = MX + 2.6, gw = W - MX - gx, gy = 2.5;
  const day = (m, d) => ({ 8: 0, 9: 31, 10: 61, 11: 92 }[m] + d - 1);
  const X = (m, d) => gx + (day(m, d) / 122) * gw;
  ["AUG", "SEP", "OCT", "NOV"].forEach((mth, i) => {
    const x = X(8 + i, 1);
    mono(s, mth, { x: x + 0.05, y: gy, w: 1, h: 0.2, fontSize: 7 });
    s.addShape(pres.shapes.LINE, { x, y: gy + 0.25, w: 0, h: 3.05, line: { color: LINE, width: 0.5 } });
  });
  const ws = [
    ["Literature & scoping", [8, 1], [9, 20], "done"],
    ["Data & preprocessing", [9, 1], [10, 15], "done"],
    ["Baseline CAE", [9, 20], [10, 18], "done"],
    ["Masked ViT-AE", [10, 5], [11, 5], "done"],
    ["CUHK Avenue + error analysis", [11, 4], [11, 16], "done"],
    ["Report & viva prep", [11, 1], [11, 26], "active"],
  ];
  ws.forEach((w, i) => {
    const y = gy + 0.38 + i * 0.42;
    txt(s, w[0], { x: MX, y: y - 0.02, w: 2.5, h: 0.3, fontSize: 11 });
    const x1 = X(...w[1]), x2 = X(...w[2]);
    const fill = w[3] === "done" ? "3A4250" : w[3] === "active" ? CYAN : CARD2;
    s.addShape(pres.shapes.RECTANGLE, { x: x1, y, w: x2 - x1, h: 0.22, fill: { color: fill }, line: { color: w[3] === "plan" ? LINE2 : fill, width: 0.75 } });
  });
  const gates = [["R1", [8, 29]], ["R2", [10, 24]], ["DRAFT", [11, 1]], ["VIVA · NOW", [11, 28]]];
  const yG = gy + 0.38 + 6 * 0.42;
  gates.forEach((g) => {
    const x = X(...g[1]);
    s.addShape(pres.shapes.DIAMOND, { x: x - 0.09, y: yG, w: 0.18, h: 0.18, fill: { color: g[0].includes("NOW") ? CYAN : BG }, line: { color: CYAN, width: 1 } });
    mono(s, g[0], { x: x - 0.6, y: yG + 0.22, w: 1.2, h: 0.2, fontSize: 6.5, align: "center", color: g[0].includes("NOW") ? CYAN : MUTED });
  });
  txt(s, "Review gates", { x: MX, y: yG - 0.04, w: 2.5, h: 0.3, fontSize: 11, color: MUTED });

  mono(s, "TOOLS IDENTIFIED — AND USED", { x: MX, y: 6.05, w: 4, h: 0.2, fontSize: 7 });
  const tools = ["Python 3", "PyTorch", "OpenCV", "NumPy · SciPy", "scikit-learn", "Matplotlib", "Git · GitHub", "Google Colab T4 GPU"];
  let tx = MX;
  tools.forEach((t) => {
    const w = 0.22 + t.length * 0.085;
    s.addShape(pres.shapes.RECTANGLE, { x: tx, y: 6.33, w, h: 0.32, fill: { color: CARD }, line: { color: LINE2, width: 0.75 } });
    mono(s, t, { x: tx, y: 6.33, w, h: 0.32, align: "center", valign: "middle", color: INK, fontSize: 7.5, charSpacing: 0.5 });
    tx += w + 0.12;
  });
}

// ======================= 10 EDA =======================
{
  const me = eda.motion_energy;
  const s = content("DATA", "08 / EXPLORATORY DATA ANALYSIS", T("What the data told us ", "before modelling."),
    "Two findings shaped the design: anomalies move differently, and they are small.",
    ["Depth of Analysis & Use of Tools", 15]);
  fitImage(s, FIG("eda_motion_energy.png"), MX, 2.35, 6.0, 3.15, "Motion energy histogram");
  fitImage(s, FIG("eda_anomaly_area.png"), 6.8, 2.35, 6.0, 3.15, "Anomaly area histogram");
  const stats = [
    [`${me.cohens_d.toFixed(2)}`, "Cohen's d", `Motion energy, anomalous vs normal test frames · Mann-Whitney p < 10⁻${Math.floor(-Math.log10(me.p_value))}`, "→ add frame-difference motion channels"],
    [`${eda.anomaly_area_pct.median.toFixed(1)} %`, "median anomaly area", `90 % of anomalous regions cover < ${eda.anomaly_area_pct.p90.toFixed(1)} % of the frame`, "→ score with patch-max, not frame mean"],
    [`${eda.fully_anomalous_test_videos.length} of ${eda.test_videos}`, "test videos 100 % anomalous", `${eda.test_anomalous_pct} % of test frames are anomalous, which inflates PR-AUC and breaks per-video normalisation`, "→ AUC-ROC on global scores as primary"],
  ];
  stats.forEach((st, i) => {
    const x = MX + i * 4.13, y = 5.6;
    txt(s, st[0], { x, y, w: 1.65, h: 0.5, fontSize: 24, bold: true, color: CYAN });
    mono(s, st[1].toUpperCase(), { x: x + 1.7, y: y + 0.17, w: 2.2, h: 0.2, fontSize: 6.5 });
    txt(s, st[2], { x, y: y + 0.55, w: 3.95, h: 0.42, fontSize: 9, color: MUTED });
    txt(s, st[3], { x, y: y + 1.0, w: 3.95, h: 0.25, fontSize: 10, bold: true });
  });
}

// ======================= 11 MODELS AS BUILT =======================
{
  const s = content("RESULTS", "09 / THE PIPELINE AS BUILT", T("Two learners, ", "one pipeline."),
    "Both models see the same 9-channel clip and are scored identically; only the representation learner differs.",
    ["Depth of Analysis & Use of Tools", 15]);
  // input strip
  card(s, MX, 2.45, 2.65, 3.9);
  mono(s, "INPUT CLIP", { x: MX + 0.2, y: 2.62, w: 2.3, h: 0.2, color: CYAN });
  [["5 frames", "grayscale · 128×192"], ["4 motion maps", "|frame t − frame t−1| × 4"], ["9 channels", "centred on scored frame"]].forEach((r, i) => {
    txt(s, r[0], { x: MX + 0.2, y: 3.05 + i * 0.95, w: 2.3, h: 0.35, fontSize: 15, bold: true });
    txt(s, r[1], { x: MX + 0.2, y: 3.42 + i * 0.95, w: 2.3, h: 0.3, fontSize: 9.5, color: MUTED });
  });
  const m = [
    ["cae", "Convolutional Autoencoder", "BASELINE · Hasan et al. 2016",
      ["3 conv stages, 24→48→96 channels, max-pool ×3", "64-channel 16×24 bottleneck, no skip connections", "Symmetric transposed-conv decoder, sigmoid output", "Loss: MSE on every pixel of normal clips"]],
    ["vit", "Masked ViT Autoencoder", "ADVANCED · He et al. 2022 · Ristea et al. 2024",
      ["16×16 patches → 96 tokens, dim 192, 4 layers, 4 heads", "Train: hide random 50 % of tokens, inpaint them", "Test: two checkerboard masks → every patch predicted while hidden", "Loss: MSE on hidden patches only"]],
  ];
  m.forEach((mm, i) => {
    const x = 3.4 + i * 4.75, w = 4.55;
    const p = P[mm[0]];
    card(s, x, 2.45, w, 3.9, { line: SERIES[mm[0]] });
    mono(s, mm[2], { x: x + 0.25, y: 2.62, w: w - 0.5, h: 0.2, color: CYAN, fontSize: 6.5, charSpacing: 0.5 });
    txt(s, mm[1], { x: x + 0.25, y: 2.92, w: w - 0.5, h: 0.4, fontSize: 16, bold: true });
    mm[3].forEach((b, j) => {
      txt(s, b, { x: x + 0.25, y: 3.45 + j * 0.42, w: w - 0.5, h: 0.4, fontSize: 10, color: INK, bullet: { indent: 12 } });
    });
    const st = [[`${(p.params / 1e6).toFixed(2)} M`, "PARAMETERS"], [`${CPU_FPS[mm[0]]}`, "FPS · 4-CORE CPU"], [`${p.epochs}`, "EPOCHS"]];
    st.forEach((q, k) => {
      txt(s, q[0], { x: x + 0.25 + k * 1.4, y: 5.3, w: 1.35, h: 0.4, fontSize: 17, bold: true });
      mono(s, q[1], { x: x + 0.25 + k * 1.4, y: 5.72, w: 1.4, h: 0.2, fontSize: 6 });
    });
  });
  mono(s, "SCORING (BOTH)  ·  squared-error map → max over 16×16 patches → Gaussian smoothing σ = 3 frames → τ = P99 of training scores",
    { x: MX, y: 6.55, w: 12.2, h: 0.2, fontSize: 7, color: INK });
}

// ======================= 12 HEADLINE RESULTS =======================
{
  const bR = tableRow(best);
  const s = content("RESULTS", "10 / RESULTS · UCSD PED2", T("Best frame-level AUC: ", `${pct(bR.auc)} %.`),
    `${LABEL[best]}. Patch-max score, one global threshold across all test videos, mean of seeds; CI = 95 % bootstrap over videos.`,
    ["Findings & Conclusions", 10]);
  const labels = variants.map((v) => LABEL[v]);
  const vals = variants.map((v) => +(100 * tableRow(v).auc).toFixed(1));
  s.addChart(pres.charts.BAR, [{ name: "AUC-ROC (%)", labels, values: vals }], {
    x: MX, y: 2.4, w: 6.3, h: 4.35, barDir: "bar", chartColors: variants.map((v) => SERIES[v]),
    catAxisLabelColor: INK, catAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 10, catAxisOrientation: "maxMin",
    valAxisLabelColor: MUTED, valAxisLabelFontFace: "+mn-lt", valAxisLabelFontSize: 8, valAxisMinVal: 50, valAxisMaxVal: 100, valAxisMajorUnit: 10,
    valGridLine: { color: LINE, size: 0.5 }, catGridLine: { style: "none" }, valAxisLineShow: false, catAxisLineShow: false,
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: INK, dataLabelFontSize: 11, dataLabelFontBold: true, dataLabelFontFace: "+mn-lt",
    dataLabelFormatCode: "0.0", showLegend: false, barGapWidthPct: 60,
    showTitle: true, title: "Frame-level AUC-ROC (%) · target 90", titleColor: MUTED, titleFontSize: 10, titleFontFace: "+mn-lt",
  });
  // table
  const hdr = ["MODEL", "AUC", "± SD", "EER", "PR-AUC", "95 % CI"].map((h) => ({ text: h, options: { fontFace: MONO, fontSize: 7, color: MUTED, fill: { color: BG }, align: "right" } }));
  hdr[0].options.align = "left";
  const rows = variants.map((v) => {
    const e = tableRow(v), ci = P[v].auc_ci95;
    const o = { fontFace: SANS, fontSize: 10.5, color: INK, fill: { color: v === best ? CARD2 : BG }, align: "right", valign: "middle" };
    return [
      { text: LABEL[v], options: { ...o, align: "left", bold: v === best } },
      { text: pct(e.auc), options: { ...o, bold: true, color: v === best ? CYAN : INK } },
      { text: e.n_seeds > 1 ? pct(e.auc_std) : "—", options: { ...o, color: MUTED } },
      { text: pct(e.eer), options: o },
      { text: pct(e.pr_auc), options: o },
      { text: `${pct(ci[0], 0)}–${pct(ci[1], 0)}`, options: { ...o, color: MUTED } },
    ];
  });
  s.addTable([hdr, ...rows], { x: 7.1, y: 2.5, w: W - MX - 7.1, colW: [2.15, 0.65, 0.6, 0.6, 0.75, 0.93], rowH: 0.42, border: { type: "solid", color: LINE, pt: 0.75 }, margin: [0, 0.06, 0, 0.06] });
  const thr = P[bestDeep].threshold_p99_train;
  card(s, 7.1, 4.85, W - MX - 7.1, 1.9);
  mono(s, `UNSUPERVISED OPERATING POINT · ${LABEL[bestDeep].toUpperCase()}`, { x: 7.3, y: 5.0, w: 5.3, h: 0.2, color: CYAN, fontSize: 7 });
  [[pct(thr.precision, 0) + " %", "PRECISION"], [pct(thr.recall, 0) + " %", "RECALL"], [pct(thr.f1, 0) + " %", "F1"], [pct(thr.fpr, 0) + " %", "FALSE-ALARM RATE"]].forEach((q, k) => {
    txt(s, q[0], { x: 7.3 + k * 1.33, y: 5.35, w: 1.3, h: 0.45, fontSize: 20, bold: true });
    mono(s, q[1], { x: 7.3 + k * 1.33, y: 5.85, w: 1.3, h: 0.2, fontSize: 6 });
  });
  txt(s, "τ = 99th percentile of scores on normal training clips — chosen without any anomaly label; global (un-normalised) scores.", { x: 7.3, y: 6.15, w: 5.3, h: 0.5, fontSize: 9, color: MUTED });
}

// ======================= 15 INTERPRETATION / ABLATIONS =======================
{
  const s = content("RESULTS", "11 / INTERPRETATION & ABLATIONS", T("What the ", "numbers", " mean."),
    "Ablations isolate the effect of each design decision; all values are frame-level AUC (%).",
    ["Depth of Analysis & Use of Tools", 15]);
  // ablation table: rows = variants, cols = mean/per-video, patch/per-video, mean/global, patch/global
  const cols = [["mean", "per-video"], ["patch_max", "per-video"], ["mean", "global"], ["patch_max", "global"]];
  const hdr = [{ text: "MODEL", options: { fontFace: MONO, fontSize: 7, color: MUTED, fill: { color: BG } } }]
    .concat(cols.map((c) => ({ text: `${c[0] === "mean" ? "FRAME MEAN" : "PATCH MAX"}\n${c[1].toUpperCase()}`, options: { fontFace: MONO, fontSize: 6.5, color: MUTED, fill: { color: BG }, align: "right" } })));
  const rows = variants.map((v) => [{ text: LABEL[v], options: { fontFace: SANS, fontSize: 10.5, color: INK, fill: { color: BG } } }]
    .concat(cols.map((c) => {
      const e = tableRow(v, c[0], c[1]);
      return { text: pct(e.auc), options: { fontFace: SANS, fontSize: 11, color: c[0] === PS && c[1] === PP ? CYAN : INK, bold: true, align: "right", fill: { color: BG } } };
    })));
  s.addTable([hdr, ...rows], { x: MX, y: 2.45, w: 6.4, colW: [2.4, 1.0, 1.0, 1.0, 1.0], rowH: [0.5, 0.45, 0.45, 0.45, 0.45], border: { type: "solid", color: LINE, pt: 0.75 }, margin: [0, 0.06, 0, 0.06], valign: "middle" });
  mono(s, "GLOBAL = one threshold for all videos (primary, highlighted) · PER-VIDEO = min-max within each video (literature protocol; distorted on Ped2 because 4 test videos are 100 % anomalous)", { x: MX, y: 4.95, w: 6.4, h: 0.4, fontSize: 6.5, charSpacing: 0.3 });
  card(s, MX, 5.5, 6.4, 1.25);
  mono(s, "STABILITY ACROSS 3 SEEDS · AUC STANDARD DEVIATION", { x: MX + 0.2, y: 5.62, w: 6, h: 0.2, color: CYAN, fontSize: 7 });
  [["cae", "CAE + motion"], ["vit", "Masked ViT-AE"]].forEach((q, k) => {
    txt(s, `± ${pct(tableRow(q[0]).auc_std)}`, { x: MX + 0.2 + k * 2.0, y: 5.9, w: 1.9, h: 0.4, fontSize: 18, bold: true });
    mono(s, q[1].toUpperCase(), { x: MX + 0.2 + k * 2.0, y: 6.35, w: 1.9, h: 0.2, fontSize: 6 });
  });
  txt(s, "Differences smaller than ~1 pt are within run-to-run noise.", { x: MX + 4.15, y: 5.92, w: 2.1, h: 0.75, fontSize: 9, color: MUTED });

  const f = (v, sc = PS, pr = PP) => (P[v] ? 100 * tableRow(v, sc, pr).auc : NaN);
  const dMotion = f("cae") - f("cae-nomotion");
  const dPatch = f(bestDeep) - f(bestDeep, "mean");
  const dArch = f("vit") - f("cae");
  const dNorm = f(bestDeep, PS, "per-video") - f(bestDeep);
  const sign = (x) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1);
  const finds = [
    [`${sign(dMotion)} pts`, "Motion channels (CAE)", dMotion >= 0 ? "Frame differences help: anomalies are partly defined by how things move, as the EDA predicted." : "Motion channels did not help the CAE yet; appearance dominates on Ped2. Revisit with optical flow."],
    [`${sign(dPatch)} pts`, "Patch-max vs frame mean", dPatch >= 0 ? "Small anomalies are no longer averaged away by thousands of normal pixels." : "Frame-mean is competitive here; patch-max remains needed for localisation."],
    [`${sign(dArch)} pts`, "Masked ViT-AE vs CAE", Math.abs(dArch) < 1.5 ? `A tie on Ped2 (within ~1 pt); the ViT gets there with ${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)}× faster CPU inference.` : dArch > 0 ? "Masking forces prediction from context, so unusual objects can't be copied through." : "The CAE's convolutional prior wins on this small dataset, consistent with ViTs needing more data."],
    [`${sign(dNorm)} pts`, "Per-video normalisation", dNorm < 0 ? "Hurts on Ped2: in the 4 fully anomalous videos it stretches anomalous frames down to 0. Global scores are the honest number." : "Inflates AUC by hiding scale differences between cameras; the global number is what a deployed system would see."],
  ];
  finds.forEach((q, i) => {
    const y = 2.45 + i * 1.1;
    card(s, 7.3, y, W - MX - 7.3, 0.98);
    txt(s, q[0], { x: 7.45, y: y + 0.12, w: 1.5, h: 0.45, fontSize: 19, bold: true, color: CYAN });
    txt(s, q[1], { x: 9.0, y: y + 0.1, w: W - MX - 9.15, h: 0.25, fontSize: 11.5, bold: true });
    txt(s, q[2], { x: 9.0, y: y + 0.38, w: W - MX - 9.15, h: 0.58, fontSize: 9, color: MUTED });
  });
}

// ======================= 13 ROC + TIMELINES =======================
{
  const s = content("RESULTS", "12 / HOW THE SCORES BEHAVE", T("Scores rise when ", "anomalies enter", " the scene."),
    `Left: ROC of every model. Right: ${LABEL[best]} score over time with ground-truth anomalous frames shaded.`,
    ["Findings & Conclusions", 10]);
  fitImage(s, FIG("roc_curves.png"), MX, 2.35, 4.6, 4.45, "ROC curves");
  fitImage(s, FIG("score_timelines.png"), 5.35, 2.35, W - MX - 5.35, 4.45, "Score timelines");
}

// ======================= 14 LOCALISATION =======================
{
  const s = content("RESULTS", "13 / SPATIAL LOCALISATION", T("Not just ", "when", " — also where."),
    "Per-pixel reconstruction error doubles as an explanation: the operator sees which region triggered the alert.",
    ["Findings & Conclusions", 10]);
  fitImage(s, FIG("localisation_heatmaps.png"), MX, 2.3, 8.3, 4.55, "Localisation heat maps");
  const notes = [
    ["Vehicles and cyclists peak", "The strongest error sits on the cart and bicycles, inside the cyan ground-truth outline; the background stays dark."],
    ["Pedestrians are the noise floor", "Walkers still leave weaker error. In Test007 that floor causes a false peak before the anomaly starts (slide 12): a case for object-level scoring."],
    ["Explainability objective", "Every alert carries where (heat map), when (score curve) and why (reconstruction error)."],
  ];
  notes.forEach((n, i) => {
    const y = 2.4 + i * 1.5;
    card(s, 9.1, y, W - MX - 9.1, 1.35);
    txt(s, n[0], { x: 9.3, y: y + 0.15, w: W - MX - 9.5, h: 0.3, fontSize: 12.5, bold: true });
    txt(s, n[1], { x: 9.3, y: y + 0.52, w: W - MX - 9.5, h: 0.75, fontSize: 9.5, color: MUTED });
  });
}

// ======================= 14 AVENUE =======================
{
  if (AV) {
    const AP = AV.primary;
    const avRow = (v) => AV.table.find((e) => e.variant === v && e.score === PS && e.protocol === PP);
    const vs = ["pca", "cae-nomotion", "cae", "vit"].filter((v) => AP[v] && avRow(v));
    const bestAv = vs.reduce((a, b) => (avRow(a).auc >= avRow(b).auc ? a : b));
    const s = content("RESULTS", "14 / GENERALISATION · CUHK AVENUE", T("Second benchmark: ", `${pct(avRow(bestAv).auc)} %`, ` (${LABEL[bestAv]}).`),
      "Identical pipeline and hyper-parameters as Ped2, no re-tuning. 16 train / 21 test videos, ~30k frames. Patch-max score, global protocol.",
      ["Findings & Conclusions", 10]);
    const hdr = ["MODEL", "AUC", "± SD", "95 % CI", "FRAME-MEAN", "PED2 AUC"].map((h) => ({ text: h, options: { fontFace: MONO, fontSize: 7, color: MUTED, fill: { color: BG }, align: "right" } }));
    hdr[0].options.align = "left";
    const rows = vs.map((v) => {
      const e = avRow(v), ci = AP[v].auc_ci95;
      const o = { fontFace: SANS, fontSize: 11, color: INK, fill: { color: v === bestAv ? CARD2 : BG }, align: "right", valign: "middle" };
      return [
        { text: LABEL[v], options: { ...o, align: "left", bold: v === bestAv } },
        { text: pct(e.auc), options: { ...o, bold: true, color: v === bestAv ? CYAN : INK } },
        { text: e.n_seeds > 1 ? pct(e.auc_std) : "—", options: { ...o, color: MUTED } },
        { text: `${pct(ci[0], 0)}–${pct(ci[1], 0)}`, options: { ...o, color: MUTED } },
        { text: pct(AV.table.find((x) => x.variant === v && x.score === "mean" && x.protocol === PP).auc), options: o },
        { text: P[v] ? pct(tableRow(v).auc) : "—", options: { ...o, color: MUTED } },
      ];
    });
    s.addTable([hdr, ...rows], { x: MX, y: 2.5, w: 6.6, colW: [2.3, 0.75, 0.65, 0.95, 1.0, 0.95], rowH: 0.45, border: { type: "solid", color: LINE, pt: 0.75 }, margin: [0, 0.06, 0, 0.06] });
    txt(s, "Avenue anomalies are larger (5–7 % of the frame vs 1.2 % on Ped2), so the frame-mean score wins here: the scoring rule should match anomaly size.", { x: MX, y: 4.4, w: 6.6, h: 0.55, fontSize: 10, color: CYAN });
    mono(s, "PUBLISHED AVENUE REFERENCE POINTS (FRAME AUC %)", { x: MX, y: 5.1, w: 6.6, h: 0.2, fontSize: 7 });
    [["Hasan 2016 · Conv AE", "70.2"], ["Liu 2018 · Future-frame prediction", "85.1"], ["Ristea 2024 · Self-distilled masked AE", "91.3"]].forEach((r, i) => {
      const y = 5.35 + i * 0.45;
      hline(s, MX, y, 6.6);
      txt(s, r[0], { x: MX, y: y + 0.1, w: 5, h: 0.3, fontSize: 10.5, color: MUTED });
      txt(s, r[1], { x: MX + 5.4, y: y + 0.1, w: 1.2, h: 0.3, fontSize: 11, bold: true, align: "right" });
    });
    const fig = AVFIG("roc_curves.png");
    if (fig) {
      card(s, 7.45, 2.45, W - MX - 7.45, 4.3, { fill: fig.includes("dark") ? CARD : "FFFFFF" });
      fitImage(s, fig, 7.55, 2.55, W - MX - 7.65, 4.1, "Avenue ROC curves");
    }
  } else {
    const s = content("RESULTS", "14 / GENERALISATION · CUHK AVENUE", T("Second benchmark: ", "CUHK Avenue."),
      "Identical pipeline and hyper-parameters as Ped2, no re-tuning.", ["Findings & Conclusions", 10]);
    card(s, MX, 2.6, W - 2 * MX, 3.8, { line: AMBER });
    mono(s, "RESULTS PENDING · RE-RUN build_viva_deck.js ONCE results/avenue/metrics/summary.json IS IN PLACE", { x: MX + 0.3, y: 2.8, w: 12, h: 0.2, color: AMBER });
  }
}

// ======================= 15 DEPLOYMENT =======================
{
  const s = content("RESULTS", "15 / FROM AUC TO AN OPERATOR'S SHIFT", T("What a control room ", "would see."),
    "At the label-free threshold τ: how many anomalous events are caught, how fast, and how often the system cries wolf.",
    ["Innovation & Implications", 10]);
  const sets = [["UCSD PED2", ERR, 10], ["CUHK AVENUE", ERR_AV, 25]];
  sets.forEach(([name, E, fpsv], k) => {
    const x = MX + k * 6.2, w = 6.0;
    card(s, x, 2.45, w, 3.0, { line: k === 0 ? CYAN : LINE });
    mono(s, `${name} · ${fpsv} FPS VIDEO`, { x: x + 0.25, y: 2.62, w: w - 0.5, h: 0.2, color: CYAN });
    if (!E) { txt(s, "Error-analysis results pending.", { x: x + 0.25, y: 3.2, w: w - 0.5, h: 0.4, fontSize: 13, color: AMBER }); return; }
    const hdr = ["MODEL", "EVENTS CAUGHT", "DELAY", "FALSE ALARMS"].map((h) => ({ text: h, options: { fontFace: MONO, fontSize: 6.5, color: MUTED, fill: { color: CARD }, align: "right" } }));
    hdr[0].options.align = "left";
    const rows = ["pca", "cae", "vit"].filter((v) => E.models[v]).map((v) => {
      const m = E.models[v];
      const o = { fontFace: SANS, fontSize: 10.5, color: INK, fill: { color: CARD }, align: "right", valign: "middle" };
      return [
        { text: LABEL[v], options: { ...o, align: "left" } },
        { text: `${m.events_detected}/${m.events} (${pct(m.event_recall, 0)} %)`, options: { ...o, bold: true } },
        { text: m.median_delay_sec == null ? "—" : `${m.median_delay_sec.toFixed(1)} s`, options: o },
        { text: m.normal_hours >= 0.1 ? `${m.false_alarm_episodes} (${m.false_alarms_per_hour.toFixed(0)}/h)` : `${m.false_alarm_episodes}`, options: o },
      ];
    });
    s.addTable([hdr, ...rows], { x: x + 0.25, y: 2.95, w: w - 0.5, colW: [2.1, 1.35, 0.8, 1.25], rowH: 0.42, border: { type: "solid", color: LINE, pt: 0.5 }, margin: [0, 0.05, 0, 0.05] });
    const nh = E.models.vit ? E.models.vit.normal_hours * 3600 : 0;
    txt(s, k === 0 ? `Only ${nh.toFixed(0)} s of normal test video on Ped2, so false alarms are a raw count. Misses are tiny objects (0.4–1.4 % of the frame) peaking just under τ.` : `Avenue anomalies are often brief (2–20 frames) and τ is strict, so event recall is low; lowering τ trades false alarms for recall.`,
      { x: x + 0.25, y: 4.7, w: w - 0.5, h: 0.65, fontSize: 9, color: MUTED });
  });
  mono(s, "RUNTIME · 4-CORE LAPTOP CPU, NO GPU", { x: MX, y: 5.7, w: 6, h: 0.2, fontSize: 7 });
  [["vit", `${CPU_FPS.vit} fps`], ["cae", `${CPU_FPS.cae} fps`], ["pca", `${CPU_FPS.pca} fps`]].forEach(([v, t], i) => {
    txt(s, t, { x: MX + i * 2.2, y: 5.95, w: 2.1, h: 0.45, fontSize: 20, bold: true, color: v === "vit" ? CYAN : INK });
    mono(s, LABEL[v].toUpperCase(), { x: MX + i * 2.2, y: 6.45, w: 2.1, h: 0.2, fontSize: 6 });
  });
  txt(s, `A camera streams 10–25 fps, so one CPU can score several feeds in real time with the masked ViT-AE. Every alert ships with a heat-map of where to look.`,
    { x: 7.3, y: 5.85, w: W - MX - 7.3, h: 0.9, fontSize: 11, color: MUTED });
}

// ======================= 16 OBJECTIVES =======================
{
  const s = content("CONCLUSIONS", "16 / OBJECTIVES → ACHIEVEMENTS", T("Every SMART objective, ", "closed."),
    "The Review 1 commitments and the evidence delivered by the final viva.", ["Findings & Conclusions", 10]);
  const bR = tableRow(bestDeep);
  const avBest = AV ? Math.max(...["cae", "vit"].map((v) => (AV.table.find((e) => e.variant === v && e.score === PS && e.protocol === PP) || { auc: 0 }).auc)) : null;
  const rows = [
    ["S", "Unsupervised frame-level detection with spatial localisation", "Normal-only training; frame scores + heat maps on both benchmarks", "MET", GREEN],
    ["M", "Frame-level AUC-ROC > 0.90", `Ped2 ${pct(bR.auc)} %` + (avBest ? ` · Avenue ${pct(avBest)} %` : "") + " with a 2.7 M-param CPU model; gap explained on slide 17", "PARTIAL", AMBER],
    ["A", "Public data, proven architectures, modest compute", "Ped2 end-to-end on a 4-core CPU; Avenue on a free Colab T4", "MET", GREEN],
    ["R", "Real-world surveillance relevance", "Alerts with time, score and location; τ set without labels; false alarms per hour reported", "MET", GREEN],
    ["T", "Delivered Aug – Nov 2026", "All four gates met; code public on GitHub, Colab notebook", "MET", GREEN],
    ["+", "CAE vs ViT head-to-head comparison", "Same pipeline, 3 seeds, bootstrap CIs, two datasets", "MET", GREEN],
  ];
  mono(s, "OBJECTIVE", { x: 1.25, y: 2.4, w: 4, h: 0.2, fontSize: 7 });
  mono(s, "EVIDENCE", { x: 6.0, y: 2.4, w: 4, h: 0.2, fontSize: 7 });
  mono(s, "STATUS", { x: 11.0, y: 2.4, w: 1.78, h: 0.2, fontSize: 7, align: "right" });
  rows.forEach((r, i) => {
    const y = 2.65 + i * 0.68;
    hline(s, MX, y, W - 2 * MX);
    txt(s, r[0], { x: MX, y: y + 0.13, w: 0.6, h: 0.4, fontSize: 20, bold: true });
    txt(s, r[1], { x: 1.25, y: y + 0.19, w: 4.6, h: 0.35, fontSize: 11.5 });
    txt(s, r[2], { x: 6.0, y: y + 0.19, w: 4.9, h: 0.45, fontSize: 10, color: MUTED });
    mono(s, r[3], { x: 10.9, y: y + 0.24, w: 1.88, h: 0.2, color: r[4], align: "right", fontSize: 7.5 });
  });
  hline(s, MX, 2.65 + 6 * 0.68, W - 2 * MX);
}

// ======================= 17 LIMITATIONS =======================
{
  const s = content("DEFENSE", "17 / LIMITATIONS & FUTURE WORK", T("What it can't do yet — ", "and what's next."),
    "Stated up front: the 0.90 target was not reached with a CPU-trainable model, and the reasons are known.",
    ["Presentation & Defense", 15]);
  card(s, MX, 2.45, 5.9, 4.3, { line: AMBER });
  mono(s, "LIMITATIONS", { x: MX + 0.25, y: 2.62, w: 5, h: 0.2, color: AMBER });
  [["Below 0.90 AUC", "Top published methods add object detectors, optical flow and adversarial losses; this project deliberately did not, to keep a clean CPU-scale comparison."],
   ["Small test sets", "Ped2 has 12 test videos, so CIs are wide; no claim that ViT beats CAE on accuracy."],
   ["Scene-specific", "Each camera needs its own normal footage; fixed cameras only."],
   ["Recall at strict τ", "Every alert is real on Ped2 but about half the anomalous frames are missed; on Avenue frame recall is 41 %. τ can be lowered."]].forEach((q, i) => {
    const y = 2.95 + i * 0.92;
    txt(s, q[0], { x: MX + 0.25, y, w: 5.4, h: 0.3, fontSize: 12.5, bold: true });
    txt(s, q[1], { x: MX + 0.25, y: y + 0.32, w: 5.4, h: 0.55, fontSize: 9.5, color: MUTED });
  });
  mono(s, "FUTURE WORK", { x: 6.85, y: 2.45, w: 5, h: 0.2, fontSize: 7, color: CYAN });
  [["01", "Object-level scoring with a person / vehicle detector — the largest gain in the literature"],
   ["02", "Future-frame prediction target and a memory module to curb over-generalisation"],
   ["03", "ComplexVAD subset for interaction anomalies (published best ≈ 0.60)"],
   ["04", "Edge deployment test on a Jetson-class device; multi-camera dashboard"],
   ["05", "Self-distillation (Ristea 2024) to push the masked ViT towards 0.90+"]].forEach((q, i) => {
    const y = 2.75 + i * 0.75;
    hline(s, 6.85, y, W - MX - 6.85);
    txt(s, q[0], { x: 6.85, y: y + 0.2, w: 0.45, h: 0.3, fontSize: 11, color: CYAN, fontFace: MONO });
    txt(s, q[1], { x: 7.35, y: y + 0.16, w: W - MX - 7.4, h: 0.5, fontSize: 11 });
  });
  hline(s, 6.85, 2.75 + 5 * 0.75, W - MX - 6.85);
}

// ======================= 18 CONCLUSIONS =======================
{
  const s = content("CONCLUSIONS", "18 / CONCLUSIONS & IMPLICATIONS", T("Design the input and the score, ", "then pick the network."),
    null, ["Findings & Conclusions", 10]);
  const vR = tableRow("vit"), cR = tableRow("cae"), nm = tableRow("cae-nomotion");
  const finds = [
    ["Finding 1", `A small masked ViT-AE is the best model on both benchmarks (Ped2 ${pct(vR.auc)} vs ${pct(cR.auc)} %${AV ? `; Avenue ${pct(avAuc("vit"))} vs ${pct(avAuc("cae"))} %` : ""}) and runs ${(CPU_FPS.vit / CPU_FPS.cae).toFixed(0)}× faster on a CPU.`],
    ["Finding 2", `Frame-difference motion channels lift the CAE from ${pct(nm.auc)} to ${pct(cR.auc)} %; patch-max scoring rescues small anomalies.`],
    ["Finding 3", "Scoring must match anomaly size (patch-max for small Ped2 objects, frame-mean for larger Avenue events), and the global protocol is the honest, deployable number."],
  ];
  finds.forEach((q, i) => {
    const y = 2.45 + i * 1.05;
    card(s, MX, y, 7.3, 0.92);
    mono(s, q[0].toUpperCase(), { x: MX + 0.25, y: y + 0.14, w: 2, h: 0.2, color: CYAN });
    txt(s, q[1], { x: MX + 0.25, y: y + 0.38, w: 6.8, h: 0.5, fontSize: 11 });
  });
  card(s, 8.1, 2.45, W - MX - 8.1, 3.02, { line: CYAN });
  mono(s, "IMPLICATIONS", { x: 8.3, y: 2.62, w: 4, h: 0.2, color: CYAN });
  [["Industry", "A CPU-only triage layer for CCTV control rooms: alerts with time, score and heat-map."],
   ["Practice", "Report global-protocol AUC and false alarms per hour, not only per-video AUC."],
   ["Specialisation", "Unsupervised learning, experimental design and statistical inference applied to an imbalanced real-world problem."]].forEach((q, i) => {
    const y = 2.95 + i * 0.83;
    txt(s, q[0], { x: 8.3, y, w: 4.2, h: 0.28, fontSize: 12, bold: true });
    txt(s, q[1], { x: 8.3, y: y + 0.28, w: 4.3, h: 0.5, fontSize: 9.5, color: MUTED });
  });
  txt(s, "Ethics: the model flags unusual activity, not identities; every alert is reviewed by a person.", { x: MX, y: 5.75, w: W - 2 * MX, h: 0.4, fontSize: 11, color: MUTED });
}

// ======================= 18 REFERENCES =======================
{
  const s = content("REFERENCES", "19 / SELECTED REFERENCES · FULL LIST (23) IN docs/literature_review.md", T("Grounded in ", "peer-reviewed", " work."), null, ["Presentation & Defense", 15]);
  const refs = [
    "Chandola, Banerjee & Kumar (2009). Anomaly detection: A survey. ACM Computing Surveys, 41(3).",
    "Mahadevan et al. (2010). Anomaly detection in crowded scenes. CVPR.",
    "Lu, Shi & Jia (2013). Abnormal event detection at 150 FPS in MATLAB. ICCV.",
    "Hasan et al. (2016). Learning temporal regularity in video sequences. CVPR.",
    "Sabokrou et al. (2017). Deep-Cascade: cascading 3D deep neural networks… IEEE Trans. Image Processing, 26(4).",
    "Sabokrou et al. (2018). Deep-anomaly: fully convolutional neural network… Computer Vision and Image Understanding, 172.",
    "Liu, Luo, Lian & Gao (2018). Future frame prediction for anomaly detection – a new baseline. CVPR.",
    "Sultani, Chen & Shah (2018). Real-world anomaly detection in surveillance videos. CVPR.",
    "Kiran, Thomas & Parakkal (2018). Deep learning methods for unsupervised VAD: an overview. Journal of Imaging, 4(2).",
    "Gong et al. (2019). Memorizing normality to detect anomaly (MemAE). ICCV.",
    "Park, Noh & Ham (2020). Learning memory-guided normality for anomaly detection. CVPR.",
    "Pang, Shen, Cao & van den Hengel (2021). Deep learning for anomaly detection: a review. ACM Computing Surveys, 54(2).",
    "Liu et al. (2021). Hybrid VAD via memory-augmented flow reconstruction and flow-guided prediction. ICCV.",
    "Dosovitskiy et al. (2021). An image is worth 16×16 words: Transformers for image recognition. ICLR.",
    "He et al. (2022). Masked autoencoders are scalable vision learners. CVPR.",
    "Ramachandra, Jones & Vatsavai (2022). A survey of single-scene video anomaly detection. IEEE TPAMI, 44(5).",
    "Ristea et al. (2024). Self-distilled masked auto-encoders are efficient video anomaly detectors. CVPR.",
    "Mumcu, Jones, Cherian & Yilmaz (2025). ComplexVAD: Detecting interaction anomalies in video. WACV Workshops.",
  ];
  refs.forEach((r, i) => {
    const col = i < 9 ? 0 : 1, row = i % 9;
    const x = MX + col * 6.2, y = 2.35 + row * 0.5;
    txt(s, String(i + 1).padStart(2, "0"), { x, y, w: 0.4, h: 0.4, fontSize: 9, color: CYAN, fontFace: MONO });
    txt(s, r, { x: x + 0.45, y, w: 5.6, h: 0.45, fontSize: 9, color: INK });
  });
}

// ======================= 19 THANK YOU =======================
{
  page += 1;
  const s = pres.addSlide();
  s.background = { color: BG };
  mono(s, "VAD · FINAL VIVA", { x: MX, y: 0.32, w: 4, h: 0.25, fontSize: 7.5 });
  txt(s, "“", { x: MX, y: 1.2, w: 1, h: 1, fontSize: 60, color: CYAN, bold: true });
  txt(s, "A model of normal is only as good as the anomalies it refuses to rebuild.", { x: MX, y: 2.1, w: 9.5, h: 1.3, fontSize: 28, bold: true });
  mono(s, "— WORKING PREMISE, CONFIRMED", { x: MX, y: 3.5, w: 5, h: 0.2 });
  txt(s, [{ text: "Thank you.", options: { breakLine: true } }, { text: "Questions & discussion welcome.", options: { color: MUTED, fontSize: 16, bold: false } }],
    { x: MX, y: 4.3, w: 8, h: 1.2, fontSize: 30, bold: true });
  hline(s, MX, 6.2, W - 2 * MX);
  [["CANDIDATE", "Naveen Kumar", "24EMDT7218"], ["GUIDE", "Dr. Praveen T", "Dept. of Mathematics, SAS"], ["CODE", "github.com/nevin7771", "video-anomaly-detection"], ["PROGRAMME", "MSc Data Science", "Final Viva · 2026–27"]].forEach((c, i) => {
    const x = MX + i * 3.06;
    mono(s, c[0], { x, y: 6.35, w: 2.9, h: 0.2, fontSize: 6.5 });
    txt(s, c[1], { x, y: 6.58, w: 2.9, h: 0.3, fontSize: 12.5 });
    mono(s, c[2], { x, y: 6.9, w: 2.9, h: 0.2, fontSize: 6.5, charSpacing: 0.5 });
  });
  mono(s, `${TOTAL} / ${TOTAL}`, { x: W - MX - 1.5, y: 7.15, w: 1.5, h: 0.2, fontSize: 7, align: "right" });
}

if (page !== TOTAL) console.warn(`Slide count ${page} != TOTAL ${TOTAL}; update TOTAL.`);
pres.writeFile({ fileName: OUT }).then((f) => console.log("Wrote", f));

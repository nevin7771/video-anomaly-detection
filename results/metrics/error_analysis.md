| Model | Events detected | Median delay (s) | False-alarm episodes / hour | Inference fps |
|---|---|---|---|---|
| PCA baseline | 12/12 (100 %) | 2.0 | 198.9 | 166 |
| CAE (appearance only) | 10/12 (83 %) | 4.3 | 198.9 | 393 |
| CAE + motion | 9/12 (75 %) | 3.2 | 0.0 | 262 |
| Masked ViT-AE + motion | 9/12 (75 %) | 3.1 | 0.0 | 309 |

Missed events (all models):

- CAE (appearance only): Test007 frames 46–180 (135 frames, 1.38 % of frame, peak score 0.97× tau)
- CAE (appearance only): Test010 frames 1–150 (150 frames, 1.08 % of frame, peak score 0.99× tau)
- CAE + motion: Test007 frames 46–180 (135 frames, 1.38 % of frame, peak score 0.92× tau)
- CAE + motion: Test010 frames 1–150 (150 frames, 1.08 % of frame, peak score 0.98× tau)
- CAE + motion: Test012 frames 88–180 (93 frames, 0.38 % of frame, peak score 0.96× tau)
- Masked ViT-AE + motion: Test007 frames 46–180 (135 frames, 1.38 % of frame, peak score 1.00× tau)
- Masked ViT-AE + motion: Test011 frames 1–180 (180 frames, 1.43 % of frame, peak score 0.99× tau)
- Masked ViT-AE + motion: Test012 frames 88–180 (93 frames, 0.38 % of frame, peak score 0.94× tau)

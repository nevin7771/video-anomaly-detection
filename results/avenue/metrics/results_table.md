| Model | Score | Protocol | Seeds | AUC-ROC | EER | PR-AUC |
|---|---|---|---|---|---|---|
| CAE (appearance only) | mean | global | 1 | 0.854 ± 0.000 | 0.216 | 0.638 |
| CAE (appearance only) | mean | per-video | 1 | 0.785 ± 0.000 | 0.289 | 0.552 |
| CAE (appearance only) | patch_max | global | 1 | 0.813 ± 0.000 | 0.274 | 0.577 |
| CAE (appearance only) | patch_max | per-video | 1 | 0.749 ± 0.000 | 0.315 | 0.500 |
| CAE + motion | mean | global | 3 | 0.836 ± 0.001 | 0.252 | 0.641 |
| CAE + motion | mean | per-video | 3 | 0.790 ± 0.000 | 0.286 | 0.584 |
| CAE + motion | patch_max | global | 3 | 0.823 ± 0.001 | 0.248 | 0.569 |
| CAE + motion | patch_max | per-video | 3 | 0.793 ± 0.002 | 0.260 | 0.545 |
| Masked ViT-AE + motion | mean | global | 3 | 0.878 ± 0.001 | 0.181 | 0.718 |
| Masked ViT-AE + motion | mean | per-video | 3 | 0.803 ± 0.002 | 0.265 | 0.602 |
| Masked ViT-AE + motion | patch_max | global | 3 | 0.848 ± 0.000 | 0.281 | 0.699 |
| Masked ViT-AE + motion | patch_max | per-video | 3 | 0.814 ± 0.001 | 0.248 | 0.592 |

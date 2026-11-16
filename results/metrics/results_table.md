| Model | Score | Protocol | Seeds | AUC-ROC | EER | PR-AUC |
|---|---|---|---|---|---|---|
| PCA baseline | mean | global | 1 | 0.762 ± 0.000 | 0.375 | 0.938 |
| PCA baseline | mean | per-video | 1 | 0.877 ± 0.000 | 0.193 | 0.964 |
| PCA baseline | patch_max | global | 1 | 0.868 ± 0.000 | 0.193 | 0.970 |
| PCA baseline | patch_max | per-video | 1 | 0.862 ± 0.000 | 0.145 | 0.955 |
| CAE (appearance only) | mean | global | 1 | 0.641 ± 0.000 | 0.488 | 0.891 |
| CAE (appearance only) | mean | per-video | 1 | 0.837 ± 0.000 | 0.256 | 0.964 |
| CAE (appearance only) | patch_max | global | 1 | 0.771 ± 0.000 | 0.296 | 0.936 |
| CAE (appearance only) | patch_max | per-video | 1 | 0.706 ± 0.000 | 0.348 | 0.899 |
| CAE + motion | mean | global | 3 | 0.707 ± 0.003 | 0.448 | 0.919 |
| CAE + motion | mean | per-video | 3 | 0.879 ± 0.002 | 0.184 | 0.968 |
| CAE + motion | patch_max | global | 3 | 0.876 ± 0.002 | 0.203 | 0.973 |
| CAE + motion | patch_max | per-video | 3 | 0.869 ± 0.002 | 0.189 | 0.970 |
| Masked ViT-AE + motion | mean | global | 3 | 0.731 ± 0.001 | 0.432 | 0.925 |
| Masked ViT-AE + motion | mean | per-video | 3 | 0.890 ± 0.002 | 0.177 | 0.973 |
| Masked ViT-AE + motion | patch_max | global | 3 | 0.883 ± 0.000 | 0.217 | 0.973 |
| Masked ViT-AE + motion | patch_max | per-video | 3 | 0.844 ± 0.001 | 0.208 | 0.962 |

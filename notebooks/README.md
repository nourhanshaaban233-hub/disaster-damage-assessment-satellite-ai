# 🛰️ Building Damage Assessment · Notebook Guide

The damage-assessment module of the [Seismic Intelligence Platform](../README.md), stage by stage. Run the notebooks in order: each one produces what the next one reads.

![PyTorch](https://img.shields.io/badge/PyTorch-Siamese%20U--Net-EE4C2C?logo=pytorch&logoColor=white)
![Data](https://img.shields.io/badge/Data-xBD%20%2F%20xView2-2C62A0)
![F1](https://img.shields.io/badge/Damage%20F1-0.62-0A7D70)

---

## The pipeline at a glance

```mermaid
flowchart TB
    subgraph P1["① Understand & split the data"]
        N01[01 · Class distribution<br/>and splits]
    end
    subgraph P2["② Build training data"]
        N02[02 · Polygons → masks] --> N03[03 · Inspect masks]
        N03 --> N04[04 · Cut into<br/>smaller tiles]
        N04 --> N05[05 · Per-channel<br/>mean & std]
        N05 --> N06[06 · NumPy shards]
    end
    subgraph P3["③ Train"]
        N07[07 · Train<br/>Siamese U-Net]
    end
    subgraph P4["④ Predict & evaluate"]
        N08[08 · Inference] --> N09[09 · Predict new tiles]
        N09 --> N10[10 · Building-level<br/>evaluation]
    end
    subgraph P5["⑤ Serve"]
        N11[11 · Flask app]
    end
    P1 --> P2 --> P3 --> P4 --> P5
```

## Stage by stage

### ① 01 · Class distribution and splits
Reads every xBD label JSON and counts buildings and building area per disaster and damage class. Most buildings are undamaged, which is the main modelling challenge. It then tests several split strategies (wind disasters only, leave-one-disaster-out, all disasters) and writes the final train/val/test split to `constants/all_disaster_splits.json`.

<p align="center"><img src="../assets/building-counts-by-damage-class.png" width="65%" alt="Building counts per damage class"></p>

### ② 02–06 · From polygons to model-ready shards

| Notebook | In | Out | Key detail |
|---|---|---|---|
| **02 · Create masks** | Label polygons (WKT) | Raster masks per tile | `shapely` + `cv2` fill each building with its damage class |
| **03 · Inspect and mask** | Masks, predictions | Visual checks, KML export | Uses `raster_label_visual.py`; converts lon/lat polygons for Google Earth |
| **04 · Make smaller tiles** | 1024 × 1024 tiles | Smaller slices (`num_slices = 10`) | Multiprocessing; smaller tiles fit GPU memory |
| **05 · Mean & std** | Training tiles | `mean_stddev.json` | Per-channel (R, G, B) statistics for normalisation |
| **06 · Make data shards** | Pre, post, mask tiles | `.npy` shards | Fast loading during training (`dataset_shard_load.py`) |

### ③ 07 · Train the Siamese U-Net

```mermaid
flowchart LR
    PRE[Pre-disaster tile] --> ENC[Shared encoder<br/>same weights]
    POST[Post-disaster tile] --> ENC
    ENC --> SEG[Decoder 1<br/>building vs background]
    ENC --> DIFF[Feature difference] --> DMG[Decoder 2<br/>damage class ×5]
    SEG & DMG --> LOSS[Combined loss]
```

The model is in `src/model/end_to_end_Siam_UNet.py`. The notebook covers parameter freezing and re-initialisation, sample visualisation each epoch, confusion matrices and checkpoints.

### ④ 08–10 · Predict and evaluate

- **08 · Inference** and **09 · Predict** run the trained checkpoint on held-out and new tiles. **Damage F1 = 0.62.**
- **10 · Building-level evaluation**: pixel accuracy isn't what responders need, so predicted masks are **polygonised and matched to real buildings by IoU**, then precision, recall and F1 are reported per damage class (`src/eval/eval_building_level.py`).

<p align="center">
  <img src="../assets/evaluation-test-tile.png" width="40%" alt="Test tile with corner cases used to check the evaluation">
  <img src="../assets/predicted-damage-map-neighbourhood.png" width="45%" alt="Predicted damage map for a neighbourhood">
</p>

### ⑤ 11 · Flask app
A minimal Flask endpoint that loads the trained model and returns a damage prediction for an uploaded image, the bridge from notebook to a usable tool.

## Source modules used by the notebooks

| Module | Role |
|---|---|
| `src/model/end_to_end_Siam_UNet.py` · `damage_unet.py` | Network definitions |
| `src/train/dataset_shard_load.py` · `train_utils.py` | Shard loader, AverageMeter, helpers |
| `src/inference/datasets.py` | Inference dataset |
| `src/eval/eval_building_level.py` | Polygon IoU matching and metrics |
| `src/data/raster_label_visual.py` | Colour-coded mask visualisation |

---

[← Back to the Seismic Intelligence Platform](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)

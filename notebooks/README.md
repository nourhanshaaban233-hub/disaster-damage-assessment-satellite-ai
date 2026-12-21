# 🛰️ Building Damage Assessment · Notebook Guide

The damage-assessment module of the [Seismic Intelligence Platform](../README.md), stage by stage. Run the notebooks in order: each one produces what the next one reads.

![PyTorch](https://img.shields.io/badge/PyTorch-Siamese%20U--Net-EE4C2C?logo=pytorch&logoColor=white)
![Data](https://img.shields.io/badge/Data-xBD%20%2F%20xView2-2C62A0)
![F1](https://img.shields.io/badge/Damage%20F1-0.62-0A7D70)

---

## The pipeline at a glance

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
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
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class N01 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class N02,N03,N04,N05,N06 c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class N07 c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class N08,N09,N10 c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class N11 c4
    style P1 fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style P2 fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style P3 fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style P4 fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style P5 fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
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
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    PRE[Pre-disaster tile] --> ENC[Shared encoder<br/>same weights]
    POST[Post-disaster tile] --> ENC
    ENC --> SEG[Decoder 1<br/>building vs background]
    ENC --> DIFF[Feature difference] --> DMG[Decoder 2<br/>damage class ×5]
    SEG & DMG --> LOSS[Combined loss]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class PRE c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class ENC c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class POST c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class SEG c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class DIFF c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class DMG c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class LOSS c6
```

The model is in `src/model/end_to_end_Siam_UNet.py`. The notebook covers parameter freezing and re-initialisation, sample visualisation each epoch, confusion matrices and checkpoints.

### ④ 08–10 · Predict and evaluate

- **08 · Inference** and **09 · Predict** load the best checkpoint (epoch 279, **validation damage F1 0.62**) and run it on tiles.
- **10 · Building-level evaluation**: pixel accuracy isn't what responders need, so predicted masks are **polygonised and matched to real buildings by IoU**, then precision, recall and F1 are reported per damage class (`src/eval/eval_building_level.py`).

<p align="center">
  <img src="../assets/evaluation-test-tile.png" width="40%" alt="Test tile with corner cases used to check the evaluation">
  <img src="../prototype/img/fire-after-prediction.jpg" width="40%" alt="Real model prediction for a wildfire neighbourhood">
</p>

### ⑤ 11 · Flask app
A minimal Flask endpoint that loads a trained checkpoint and accepts an uploaded image: a first sketch of the bridge from notebook to a usable tool. The response body is still a placeholder.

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

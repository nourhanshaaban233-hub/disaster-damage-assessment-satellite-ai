# 🌍 Seismic Intelligence Platform

**Graduation project · B.Sc. Data Science, Alexandria University (2024)**

Assess building damage after natural disasters from satellite imagery, and estimate earthquake magnitude and depth from seismic records, in one platform.

![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-Siamese%20U--Net-EE4C2C?logo=pytorch&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Random%20Forest-F7931E?logo=scikitlearn&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-API-000000?logo=flask&logoColor=white)
![Data](https://img.shields.io/badge/Data-xBD%20%7C%20USGS-2C62A0)

<p align="center">
  <img src="assets/satellite-before-hurricane.png" width="32%" alt="Satellite image before Hurricane Florence">
  <img src="assets/satellite-after-hurricane.png" width="32%" alt="Same area after Hurricane Florence">
  <img src="assets/model-output-damage-map.png" width="32%" alt="Model output: buildings coloured by damage class">
</p>
<p align="center"><sub><b>Before</b> · <b>After</b> · <b>Model output</b>: every building outlined and coloured by predicted damage level</sub></p>

---

## Why

After a hurricane, flood or earthquake, responders need to know **which buildings are damaged and how badly**, fast. Walking the area takes days. Satellite images arrive in hours. This project turns a pair of satellite images, taken before and after the event, into a **building-by-building damage map**, and adds a model that estimates **earthquake magnitude and depth** from location and time.

## What it does

| Module | Input | Output |
|---|---|---|
| **Damage assessment** | Pre- and post-disaster satellite tiles (xBD) | Building footprints + damage class per building: *no damage, minor, major, destroyed* |
| **Building-level evaluation** | Predicted masks + ground-truth polygons | Precision, recall and F1 per damage class, matched by polygon IoU |
| **Earthquake estimation** | Latitude, longitude, date/time of seismic events | Predicted magnitude and depth (Random Forest) |
| **Serving** | A satellite image tile | Damage prediction from a Flask endpoint |

## Architecture

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph Data["📦 Data pipeline"]
        A[xBD satellite images<br/>pre + post disaster] --> B[Polygon labels → raster masks]
        B --> C[Slice into tiles<br/>+ augmentation]
        C --> D[Per-channel mean / std]
        D --> E[Train / val / test splits<br/>by disaster]
        E --> F[NumPy data shards]
    end

    subgraph Model["🧠 Siamese U-Net (PyTorch)"]
        G[Pre-disaster tile] --> H[Shared encoder]
        I[Post-disaster tile] --> H
        H --> J[Decoder: building segmentation<br/>building / background]
        H --> K[Difference features → decoder<br/>damage classification, 5 classes]
    end

    subgraph Eval["📏 Evaluation & serving"]
        L[Polygonize predictions] --> M[Match to labels by IoU]
        M --> N[Per-class precision / recall / F1]
        J --> L
        K --> L
        K --> O[Flask app<br/>damage map]
    end

    F --> G
    F --> I

    subgraph Quake["🌐 Earthquake estimation"]
        P[USGS & historical<br/>earthquake records] --> Q[Feature engineering<br/>lat, long, timestamp]
        Q --> R[Random Forest regressor<br/>magnitude + depth]
        R --> S[Range-based accuracy<br/>on the last 30 days of USGS data]
    end
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class A,B,C,D,E,F c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class G,H,I,J,K c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class L,M,N,O c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class P,Q,R,S c3
    style Data fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style Model fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style Eval fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style Quake fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

## Results

| Task | Metric | Result |
|---|---|---|
| Damage classification (inference on held-out tiles) | F1 | **0.62** |
| Earthquake magnitude (USGS, past 30 days) | Accuracy within magnitude range | **0.83** |
| Earthquake depth (USGS, past 30 days) | Accuracy within depth range | **0.96** |

<p align="center">
  <img src="assets/building-counts-by-damage-class.png" width="70%" alt="Building counts per damage class">
</p>
<p align="center"><sub>Class balance across disasters: most buildings are undamaged, which makes the damaged classes harder to learn</sub></p>

<p align="center">
  <img src="assets/damage-class-legend.png" width="60%" alt="Damage class colour legend"><br/>
  <img src="assets/predicted-building-footprints.png" width="45%" alt="Predicted building footprints">
</p>

<p align="center">
  <img src="assets/earthquake-locations-and-predictions.png" width="80%" alt="Earthquake locations in the training data">
</p>

## Repository structure

```
disaster-damage-assessment-satellite-ai/
├── earthquake-magnitude-depth-prediction/   # earthquake model + its README
├── src/
│   ├── model/        # Siamese U-Net and a lighter damage U-Net
│   ├── data/         # raster label visualisation
│   ├── train/        # sharded dataset loader, training utilities
│   ├── eval/         # building-level evaluation (polygon IoU matching)
│   └── inference/    # inference dataset
├── notebooks/        # 01–11 damage pipeline (+ guide README)
├── constants/        # label map and disaster splits
└── assets/           # images used in this README
```

| Notebook | Step |
|---|---|
| `01_class_distribution_and_splits` | Building counts per disaster and damage class; train/val/test splits |
| `02_create_masks` · `03_inspect_and_mask` | Turn label polygons into masks; inspect predictions |
| `04_make_smaller_tiles` · `05_compute_mean_stddev` · `06_make_data_shard` | Tiling, normalisation statistics, NumPy shards |
| `07_train_siamese_unet` | Training loop, validation, confusion matrices, checkpoints |
| `08_inference` · `09_predict` | Run the trained model on new tiles |
| `10_eval_building_level` | Building-level metrics |
| `11_flask_app` | Serve predictions from a Flask endpoint |


📖 **Dedicated READMEs:** [Damage-assessment notebook guide](notebooks/README.md) · [Earthquake magnitude & depth project](earthquake-magnitude-depth-prediction/README.md)

## How to run

```bash
git clone https://github.com/nourhanshaaban233-hub/disaster-damage-assessment-satellite-ai.git
cd disaster-damage-assessment-satellite-ai
pip install -r requirements.txt
jupyter lab notebooks/
```

The full xBD dataset (~50 GB) and the trained checkpoint are not included because of their size. Download the imagery from [xView2](https://xview2.org/dataset) and run notebooks 01 → 07 to rebuild the shards and train the model.

## Acknowledgements

- Imagery and labels: **xBD** dataset from the [xView2 challenge](https://xview2.org/).
- The Siamese U-Net, the sharded dataset loader and the building-level evaluation build on Microsoft's open-source [nlrc-building-damage-assessment](https://github.com/microsoft/nlrc-building-damage-assessment) work, released under the MIT License. Those files keep their original copyright headers.
- Earthquake records: [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/earthquakes/feed/).

---

**Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)

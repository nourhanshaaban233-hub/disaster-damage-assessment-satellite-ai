# 🌍 Seismic Intelligence Platform

**Graduation project · B.Sc. Data Science, Alexandria University (2024) · team project**

A platform for the hours after a disaster: watch earthquakes live, turn before-and-after satellite images into a building-by-building damage map, estimate building risk, and hand responders one report.

**My part: satellite damage assessment.** I was responsible for the xBD data preparation, the Siamese U-Net implemented layer by layer in PyTorch, its two-stage training, and the evaluation.

![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-Siamese%20U--Net-EE4C2C?logo=pytorch&logoColor=white)
![Parameters](https://img.shields.io/badge/Parameters-3.73M%20from%20scratch-0A7D70)
![Training](https://img.shields.io/badge/Training-320%20epochs%20%C2%B7%2013%20days-5A48C2)
![Data](https://img.shields.io/badge/Data-xBD%20%7C%20USGS-2C62A0)

### [▶ Open the interactive prototype](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/) · [🧠 Read the network layer by layer](docs/model-architecture.md)

<p align="center">
  <img src="prototype/img/fire-before.jpg" width="32%" alt="Satellite image before a wildfire">
  <img src="prototype/img/fire-after.jpg" width="32%" alt="Same neighbourhood after the wildfire">
  <img src="prototype/img/fire-after-prediction.jpg" width="32%" alt="Model prediction: destroyed buildings in pink, undamaged in green">
</p>
<p align="center"><sub><b>Before</b> · <b>After</b> · <b>Our model's prediction</b>: burnt houses marked destroyed (pink), surviving ones undamaged (green)</sub></p>

---

## Why

After a hurricane, fire or earthquake, responders need to know **which buildings are damaged and how badly**, fast. Walking the area takes days. Satellite images arrive in hours. Comparing an image from before with one from after shows what changed, and where help is needed first.

## The full cycle

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    M[1 · Monitor<br/>live USGS feed] --> A[2 · Assess<br/>satellite damage map]
    A --> R[3 · Estimate risk<br/>grade · height · floors]
    R --> G[4 · Look ahead<br/>magnitude range]
    G --> T[5 · Respond<br/>report with<br/>priority zones]
    T -.new event.-> M
    classDef c0 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class M,R,G c0
    classDef c1 fill:#FCE3DA,stroke:#E07A5F,stroke-width:3px,color:#6B2A17
    class A c1
    classDef c2 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class T c2
```

| Step | What it does | Method | Built by |
|---|---|---|---|
| 1 · Monitor | Latest events, counts per continent and magnitude range | USGS feed, Flask API, React map | Team |
| **2 · Assess** | **Building footprints and damage class per pixel: no damage, minor, major, destroyed** | **Siamese U-Net in PyTorch on xBD** | **My part** |
| 3 · Estimate risk | Damage grade, then height, then floors after an earthquake | XGBoost and a neural network on the Gorkha, Nepal survey | Team |
| 4 · Look ahead | Typical magnitude and depth range for a place | Random Forest | Team |
| 5 · Respond | One report with the zones to visit first | Added in the prototype | Prototype |

## Interactive prototype

<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/?demo#damage"><img src="assets/platform-damage-assessment.png" width="49%" alt="Damage assessment page with a before and after slider"></a>
  <a href="https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#model"><img src="assets/platform-model-explorer.png" width="49%" alt="Clickable layer by layer view of the Siamese U-Net"></a>
</p>
<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#monitor"><img src="assets/platform-live-monitor.png" width="70%" alt="Live earthquake map"></a>
</p>

| Page | Real or demonstration |
|---|---|
| [Live monitor](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#monitor) | Live USGS data |
| [Damage assessment](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/?demo#damage) | Real prediction saved from the trained model; new uploads are not scored |
| [Inside the model](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#model) | Real layer shapes and parameter counts, measured from the code |
| [Building risk](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#risk) and [magnitude range](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#magnitude) | Simple demonstration rules, labelled on the page |
| [Report](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#report) | Built from what you did on the other pages |

## Building the network layer by layer

I did not call a ready-made segmentation library or load a pretrained backbone. Every block is written out with PyTorch's basic layers: 36 convolution layers, 3,728,727 parameters, trained from random weights.

1. **One U-Net, two images.** The before and after tiles go through the same encoder and decoder with shared weights, so the same building gives the same features in both.
2. **Subtract at five levels.** The network subtracts the two feature maps at the bottleneck and at each of the four encoder levels. What did not change cancels out.
3. **A damage branch learns from the difference** and labels every pixel with one of five classes.
4. **Train in two stages.** 250 epochs to find buildings, then 70 epochs on damage only, by setting the segmentation loss weight to zero.
5. **Weighted loss for rare damage.** Class weights of 1, 35, 70, 150 and 120, because most pixels are background and most buildings survive.

The design and part of the code follow Microsoft's open-source building damage assessment project; see [Acknowledgements](#acknowledgements). **Full walkthrough with shapes and code: [docs/model-architecture.md](docs/model-architecture.md)**

## Architecture of the whole system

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

**Damage assessment (my part)**

| Task | Train F1 | Validation F1 | Validation accuracy |
|---|---|---|---|
| Building segmentation | 0.75 | **0.74** | 98% |
| Damage classes (harmonic mean of 4) | 0.71 | **0.60** | 91% |

The figures come from the final presentation. The best saved checkpoint (epoch 279) reached **0.62** validation F1 on damage. Accuracy looks high because most pixels are background, so F1 is the honest measure.

**Other modules (team)**

| Task | Model | Score |
|---|---|---|
| Damage grade from building structure | XGBoost, tuned | F1 micro 0.72 |
| Building height after | XGBoost, tuned | R² 0.68 |
| Floors after | Deep neural network | R² 0.90 |
| Magnitude range | Random Forest | 0.83 of events in the right range |
| Depth range | Random Forest | 0.96 of events in the right range |

### The data the model learns from

<p align="center">
  <img src="assets/labels-harvey-damage.png" width="42%" alt="Human damage labels for a Hurricane Harvey tile">
  <img src="assets/labels-florence-buildings.png" width="42%" alt="Human building labels for a Hurricane Florence tile">
</p>
<p align="center"><sub><b>Human labels from xBD, not predictions.</b> Left: Hurricane Harvey. Right: Hurricane Florence</sub></p>
<p align="center"><img src="assets/damage-class-legend.png" width="60%" alt="Damage class colour legend"></p>

<p align="center">
  <img src="assets/building-counts-by-damage-class.png" width="70%" alt="Building counts per damage class">
</p>
<p align="center"><sub>Most buildings are undamaged, which makes the damaged classes harder to learn</sub></p>

## Repository structure

```
disaster-damage-assessment-satellite-ai/
├── prototype/        # interactive website of the full cycle
├── docs/             # the network layer by layer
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
| `02_create_masks` · `03_inspect_and_mask` | Turn label polygons into masks; inspect labels and predictions |
| `04_make_smaller_tiles` · `05_compute_mean_stddev` · `06_make_data_shard` | Tiling, normalisation statistics, NumPy shards |
| `07_train_siamese_unet` | Training loop, validation, confusion matrices, checkpoints |
| `08_inference` · `09_predict` | Run the trained model on new tiles |
| `10_eval_building_level` | Building-level metrics |
| `11_flask_app` | Serve predictions from a Flask endpoint |


📖 **Dedicated READMEs:** [Network layer by layer](docs/model-architecture.md) · [Damage-assessment notebook guide](notebooks/README.md) · [Earthquake magnitude & depth project](earthquake-magnitude-depth-prediction/README.md)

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
- `src/model/damage_unet.py` is a smaller single-image variant with two outputs.
- The live monitor, building-risk and magnitude modules were built with my graduation-project teammates.
- Earthquake records: [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/earthquakes/feed/).

---

**Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)

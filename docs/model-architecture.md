# 🧠 The Siamese U-Net, layer by layer

How the damage-assessment network in the [Seismic Intelligence Platform](../README.md) is built. Every shape and parameter count below was measured by running the code on a 256 × 256 tile.

**[▶ Click through the same network in the prototype](https://nourhanshaaban233-hub.github.io/disaster-damage-assessment-satellite-ai/prototype/#model)** · Code: [`src/model/end_to_end_Siam_UNet.py`](../src/model/end_to_end_Siam_UNet.py)

| | |
|---|---|
| Inputs | Two RGB tiles of the same place, 3 × 256 × 256 each |
| Outputs | Building mask for each image (2 classes) and one damage map (5 classes) |
| Convolution layers | 36 |
| Parameters | 3,728,727 |
| Pretrained weights or segmentation library | None |

## The whole network

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    X1[Before tile<br/>3 × 256 × 256] --> E1[Encoder<br/>16 → 32 → 64 → 128]
    X2[After tile<br/>3 × 256 × 256] --> E2[Encoder<br/>16 → 32 → 64 → 128]
    E1 <-. shared weights .-> E2
    E1 --> B1[Bottleneck<br/>256 × 16 × 16] --> D1[Decoder<br/>128 → 64 → 32 → 16] --> S1([Building mask, before])
    E2 --> B2[Bottleneck<br/>256 × 16 × 16] --> D2[Decoder<br/>128 → 64 → 32 → 16] --> S2([Building mask, after])
    B1 --> F[Subtract the bottlenecks]
    B2 --> F
    E1 -->|4 levels| Q[Subtract the<br/>encoder features]
    E2 -->|4 levels| Q
    F --> P[Damage branch<br/>256 → 128 → 64 → 32]
    Q --> P
    P --> O([Damage map<br/>5 classes per pixel])
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class X1,E1,B1,D1,S1 c0
    classDef c1 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class X2,E2,B2,D2,S2 c1
    classDef c2 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class F,Q,P,O c2
```

## 1 · The building block

Everything is made from one small block, written out by hand and reused 13 times:

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Channels in"]
    S1["<b>Convolution</b><br/>3 × 3, padding 1"]
    S2["<b>Batch norm</b><br/>and ReLU"]
    S3["<b>Convolution</b><br/>3 × 3, padding 1"]
    S4["<b>Batch norm</b><br/>and ReLU"]
    S5["<b>Output</b><br/>Same size<br/>new channels"]
    S0 --> S1 --> S2 --> S3 --> S4 --> S5
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S2,S4 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1,S3 k2
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S5 k4
```

- **Two 3 × 3 convolutions** see a wider area than one, with an extra non-linearity between them.
- **`padding=1`** keeps the size unchanged, so encoder and decoder maps line up later.
- **`bias=False`** because batch norm already has its own shift.

## 2 · Encoder: what is in the image

| Layer | Output (channels × height × width) | Parameters |
|---|---|---|
| `encoder1` | 16 × 256 × 256 | 2,800 |
| `encoder2` | 32 × 128 × 128 | 13,952 |
| `encoder3` | 64 × 64 × 64 | 55,552 |
| `encoder4` | 128 × 32 × 32 | 221,696 |
| `bottleneck` | 256 × 16 × 16 | 885,760 |

Max pooling halves the size between levels while the channels double. Early layers find edges and colours; deeper ones see whole roofs and their surroundings.

## 3 · Decoder: where the buildings are

| Layers | Output | Parameters |
|---|---|---|
| `upconv4` + `decoder4` | 128 × 32 × 32 | 574,080 |
| `upconv3` + `decoder3` | 64 × 64 × 64 | 143,680 |
| `upconv2` + `decoder2` | 32 × 128 × 128 | 36,000 |
| `upconv1` + `decoder1` | 16 × 256 × 256 | 9,040 |
| `conv_s` (1 × 1) | 2 × 256 × 256 | 34 |

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>From below</b><br/>Small map"]
    S1["<b>upconv4</b><br/>Double the size"]
    S2["<b>Join</b><br/>with the map of<br/>encoder4"]
    S3["<b>decoder4</b><br/>One building block"]
    S4["<b>To the next level</b><br/>"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1,S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

The **skip connections** bring back the fine detail lost in pooling, so outlines stay sharp.

## 4 · Siamese part: what changed

Both images use the **same** encoder and decoder. If a building did not change, its features are nearly the same and subtracting them leaves almost nothing.

| Layers | Takes | Output | Parameters |
|---|---|---|---|
| Bottleneck difference | after − before | 256 × 16 × 16 | 0 |
| `upconv4_c` + `conv4_c` | + `encoder4` difference | 256 × 32 × 32 | 1,311,872 |
| `upconv3_c` + `conv3_c` | + `encoder3` difference | 128 × 64 × 64 | 361,024 |
| `upconv2_c` + `conv2_c` | + `encoder2` difference | 64 × 128 × 128 | 90,400 |
| `upconv1_c` + `conv1_c` | + `encoder1` difference | 32 × 256 × 256 | 22,672 |
| `conv_c` (1 × 1) | | 5 × 256 × 256 | 165 |

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Bottlenecks</b><br/>After − before"]
    S1["<b>Double the size</b><br/>"]
    S2["<b>Join</b><br/>with the difference of<br/>the encoder maps"]
    S3["<b>conv4_c</b><br/>One building block"]
    S4["<b>Repeat</b><br/>for levels 3, 2, 1"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1,S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

## 5 · Data preparation

1. **Normalise:** scale pixels to 0–1, then use the mean and standard deviation of each colour channel.
2. **Make masks:** read the building polygons from the xBD label files and fill them with their damage class. A 2-pixel border keeps neighbouring buildings apart.
3. **Cut tiles:** each 1024 × 1024 image becomes 20 tiles of 256 × 256.
4. **Split:** 80% training, 10% validation, 10% test.
5. **Shard:** store the 30.9 GB as NumPy shards, so training loads one part at a time.

## 6 · Training in two stages

| | Stage 1: find buildings | Stage 2: grade damage |
|---|---|---|
| Epochs | 250 | 70 |
| Learning rate | 0.01 | 0.005 |
| Batch size | 32 | 32 |
| Loss mix (before, after, damage) | 0.5, 0.5, 0 | 0, 0, 1 |
| Class weights in the cross-entropy loss | 1, 15 | 1, 35, 70, 150, 120 |

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Three errors</b><br/>Buildings before<br/>Buildings after<br/>Damage"]
    S1["<b>Multiply</b><br/>Stage 1: 0.5, 0.5, 0<br/>Stage 2: 0, 0, 1"]
    S2["<b>Add</b><br/>One total error"]
    S3["<b>Correct</b><br/>the weights with Adam"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S1 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

Training both tasks at once made them interfere. Setting a loss weight to zero lets each stage optimise one task only. In total: 320 epochs over 13 days, with Adam.

## 7 · Results

| Task | Train F1 | Validation F1 | Train accuracy | Validation accuracy |
|---|---|---|---|---|
| Building segmentation | 0.75 | 0.74 | 98% | 98% |
| Damage classes (harmonic mean of 4) | 0.71 | 0.60 | 93% | 91% |

The best saved checkpoint, epoch 279, reached 0.62 validation F1 on damage.

<p align="center">
  <img src="../prototype/img/fire-before-prediction.jpg" width="42%" alt="Prediction before the wildfire: all buildings undamaged">
  <img src="../prototype/img/fire-after-prediction.jpg" width="42%" alt="Prediction after the wildfire: many buildings destroyed">
</p>
<p align="center"><sub>Real predictions for one neighbourhood. Left: before the wildfire. Right: after it</sub></p>

## Limits

- The drop from 0.71 to 0.60 on damage shows some overfitting. *Minor* and *major* damage are the hardest to tell apart from above.
- The harmonic mean is strict: one weak class pulls the whole score down.
- Next steps I would try: a pretrained encoder as a comparison, focal loss, and testing on a disaster type the model never saw.

## Credit

The architecture follows Microsoft's open-source building damage assessment project, and `end_to_end_Siam_UNet.py`, the shard loader and the building-level evaluation are adapted from it under the MIT License. See [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

---

[← Back to the Seismic Intelligence Platform](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)

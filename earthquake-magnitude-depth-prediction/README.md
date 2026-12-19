# 🌐 Earthquake Magnitude & Depth Estimation

**Given where and when a seismic event happens, how strong and how deep is it likely to be?** This is the second module of the [Seismic Intelligence Platform](../README.md). A Random Forest trained on millions of historical earthquake records predicts magnitude and depth, and is then tested on the **last 30 days of live USGS data**.

![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Random%20Forest-F7931E?logo=scikitlearn&logoColor=white)
![Data](https://img.shields.io/badge/Data-USGS%20%2B%20historical-2C62A0)

---

## Pipeline

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    H[(Historical catalogue<br/>3.86 M events)] --> CL[Clean<br/>→ 3.75 M events]
    CL --> SM[Sample 500 k]
    SM --> FE[Features<br/>Unix timestamp ·<br/>latitude · longitude]
    FE --> SP[80 / 20 split]
    SP --> RF[Random Forest regressor<br/>multi-output:<br/>magnitude + depth]
    RF --> BIN[Bin predictions<br/>magnitude 0–2 … 8–10<br/>depth 0–100 … 550–750 km]
    BIN --> EV1[Held-out test]
    USGS[(USGS feed<br/>past 30 days)] --> EV2[Live test]
    RF --> EV2
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class H,EV1 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class CL,USGS c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class SM,EV2 c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class FE c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class SP c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class RF c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class BIN c6
```

## Why range accuracy?

A single exact magnitude is hard to predict and not what responders act on. They act on bands: *minor (0–2)*, *light (2–4)*, *strong (4–6)*. So predictions and actual values are binned into the same ranges, and accuracy is the share of events whose predicted band matches the real one.

| Band | Magnitude | Depth (km) |
|---|---|---|
| 1 | 0–2 | 0–100 |
| 2 | 2–4 | 100–250 |
| 3 | 4–6 | 250–400 |
| 4 | 6–8 | 400–550 |
| 5 | 8–10 | 550–750 |

## Results

| Test set | Magnitude band accuracy | Depth band accuracy |
|---|---|---|
| Held-out 20 % of historical data | **0.83** | **0.96** |
| USGS live feed, past 30 days | **0.83** | **0.96** |

<p align="center">
  <img src="../assets/earthquake-locations-and-predictions.png" width="85%" alt="Earthquake locations in the training data">
</p>

<p align="center">
  <img src="../assets/earthquake-magnitude-depth-ranges.png" width="48%" alt="Distribution of predicted magnitude and depth ranges">
  <img src="../assets/earthquake-prediction-residuals.png" width="48%" alt="Residuals of magnitude predictions">
</p>
<p align="center"><sub>Predicted range distribution · residuals of the magnitude model</sub></p>

<p align="center">
  <img src="../assets/earthquake-feature-correlation.png" width="45%" alt="Correlation between timestamp, location, magnitude and depth">
</p>

## Limits

- Location and time alone explain depth well (subduction zones are deep everywhere), but magnitude bands are dominated by small events, so the 0.83 may partly reflect class imbalance.
- The next step is to add tectonic-plate distance and recent local activity as features, and report per-band recall.

📓 [`earthquake_magnitude_depth_prediction.ipynb`](earthquake_magnitude_depth_prediction.ipynb) (run on Kaggle; data paths point to `/kaggle/input/...`)

---

[← Back to the Seismic Intelligence Platform](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)

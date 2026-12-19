# 🌐 Earthquake Magnitude & Depth Estimation

**Given where and when a seismic event happens, how strong and how deep is it likely to be?** This is the second module of the [Seismic Intelligence Platform](../README.md). A Random Forest trained on millions of historical earthquake records predicts magnitude and depth, and is then tested on the **last 30 days of live USGS data**.

![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Random%20Forest-F7931E?logo=scikitlearn&logoColor=white)
![Data](https://img.shields.io/badge/Data-USGS%20%2B%20historical-2C62A0)

---

## Pipeline

```mermaid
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

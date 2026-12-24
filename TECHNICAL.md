# How the damage map is made

This guide shows the way from two satellite photos to a damage grade for every building. My part is the damage assessment. The live map, building-risk and magnitude modules were built by my teammates. There is no code here, only diagrams and tables.

[Back to the project](README.md)

---

## 1. Architecture

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    A["<b>Photo before</b><br/>"]
    B["<b>Photo after</b><br/>"]
    P["<b>Prepare</b><br/>Small tiles<br/>normal colours"]
    N["<b>Siamese U-Net</b><br/>Same network reads<br/>both photos"]
    M["<b>Subtract</b><br/>Only the change<br/>is left"]
    O["<b>Damage map</b><br/>5 classes<br/>for each pixel"]
    Q["<b>Building result</b><br/>One grade for<br/>each building"]
    A --> P
    B --> P
    P --> N --> M --> O --> Q
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class A,B k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class P k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class N k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class M k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class O,Q k4
```

## 2. Data preparation

| Step | Input | What happens | Rule | Output |
|---|---|---|---|---|
| **1. Look at the data** | xBD photos and labels | Count buildings by damage class and disaster | 80% to learn, 10% to check, 10% to test | Lists of files |
| **2. Draw masks** | Outlines of buildings | Each outline is filled with its class | A border of 2 pixels keeps neighbours apart | Mask photo |
| **3. Cut** | 1,024 × 1,024 photos | Small tiles that fit in memory | 20 tiles of 256 × 256 for each photo | Tiles |
| **4. Colours** | Tiles | Mean and spread of each colour | Value − mean, ÷ spread | Normal colours |
| **5. Pack** | Tiles | Many tiles are saved in one file | NumPy files (shards), read one by one | 30.9 GB ready to learn |

## 3. The network

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Two tiles</b><br/>Before and after"]
    S1["<b>Encoder</b><br/>What is in the photo?<br/>16 to 256 channels"]
    S2["<b>Decoder</b><br/>Where is it?<br/>Back to full size"]
    S3["<b>Damage branch</b><br/>After − before<br/>at 5 levels"]
    S4["<b>Three outputs</b><br/>Buildings before, after<br/>and damage"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1,S2 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S3 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

36 convolution layers and 3,728,727 parameters, from random weights. [See every layer](docs/model-architecture.md).

## 4. Learning in two stages

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Stage 1</b><br/>250 rounds<br/>Find buildings"]
    S1["<b>Change the goal</b><br/>Error of the buildings<br/>counts 0 now"]
    S2["<b>Stage 2</b><br/>70 rounds<br/>Grade the damage"]
    S3["<b>Model</b><br/>Best version<br/>is saved"]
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

Most pixels are ground, and most buildings are not damaged. So a mistake on a rare class costs more: weights 1, 35, 70, 150 and 120.

## 5. From pixels to buildings

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Damage map</b><br/>Classes of pixels"]
    S1["<b>Outlines</b><br/>Pixels of one building<br/>become one shape"]
    S2["<b>Match</b><br/>Overlap with the<br/>real outline"]
    S3["<b>Score</b><br/>Right, wrong<br/>and missed buildings"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

## 6. Libraries and functions

| Library | Functions | Used here for |
|---|---|---|
| PyTorch | `Conv2d` `BatchNorm2d` `ReLU` `MaxPool2d` `ConvTranspose2d` `cat` | The parts of the network |
| PyTorch | `CrossEntropyLoss` `Adam` `DataLoader` | Error with weights, learning, batches |
| NumPy | `load` `save` | Packed tiles |
| Shapely, OpenCV | `Polygon` `fillPoly` | Outlines of buildings to masks |
| rasterio | `shapes` | Pixels back to outlines |
| My own functions | `harmonic_mean` | One score from the F1 of the 4 damage classes |
| Flask | `route` | First sketch of the web service |

## 7. Where each module comes from

| Module | Built by |
|---|---|
| Damage assessment: data, network, training, test | Me. The design follows Microsoft's open-source project, and parts of the code are adapted from it |
| Live earthquake map, building risk, magnitude and depth | My teammates |
| Website | Our shared design |

## 8. Results and limits

| Task | F1 on new photos |
|---|---|
| Find buildings | 0.74 |
| Grade the damage | 0.60 |

- *Minor* and *major* damage look almost the same from above.
- The score is lower on new photos than on learning photos, so the model learned some details by heart.
- In the magnitude module, the search for the best settings starts again for every batch of data. The saved model therefore knows only the last batch. A next version should learn from all data at once.

---

[Back to the project](README.md)

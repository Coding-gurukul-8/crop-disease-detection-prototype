# CropCare demo script (5 minutes)

## Before the demo
This script assumes mock mode. To run it on the real backend, start the backend with `SEED_DEMO=1` (see `../backend/README.md`), type the demo login by hand and skip the Demo tools steps.

1. `VITE_USE_MOCK=true npm run build && npm run preview`, then open http://localhost:4173.
2. Reset data if the app was used before: Profile > Demo tools > Reset demo data.
3. Have the sample images below ready in one folder.

## Click path
| Time | Do | Say / check |
|---|---|---|
| 0:00 | Log in: "Use demo account" > Log in | `demo@cropcare.app` / `Demo@1234` |
| 0:30 | Dashboard | Stats and recent scans |
| 1:00 | New Scan > choose `tomato.jpg` > Analyze | The result is simulated |
| 1:45 | Open the guidance sections; "Was this correct?" > No > Submit feedback | Toast appears |
| 2:15 | New Scan > `uncertain.jpg` > Analyze | Low-confidence warning |
| 2:45 | History: Crop = Tomato, click Confidence, open a row, Back | Same filter and sort return |
| 3:30 | Profile: Edit Profile > change location > Save; Change photo | Navbar avatar updates |
| 4:15 | About | Placeholders are intentional until the model is trained |
| 4:45 | Avatar menu > Logout | |

## Fallback tips
1. **A scan fails:** press "Try again". If it keeps failing, check that Demo tools > "Simulate offline" is unchecked.
2. **Data looks wrong or login fails:** Profile > Demo tools > Reset demo data. If you can't log in, clear this site's data in the browser and reload.
3. **Blank or stuck page:** reload. As a last resort use a private window, which starts with fresh seed data.

## Sample leaf images
Use your own photos (safest), Wikimedia Commons (check each file's licence and credit), or a public research dataset such as PlantVillage (read its licence terms first). Use JPEG, PNG or WEBP under 10 MB.

The mock reads only the **file name**, never the picture:

| File name | Result |
|---|---|
| `tomato.jpg`, `tomato_2.jpg` | A random tomato class |
| `tomato_healthy.jpg` | Tomato, Healthy |
| `potato.jpg` | A random potato class |
| `potato_healthy.jpg` | Potato, Healthy |
| `corn.jpg` | A random corn class |
| `corn_healthy.jpg` | Corn, Healthy |
| `uncertain.jpg` | Random class with low confidence |

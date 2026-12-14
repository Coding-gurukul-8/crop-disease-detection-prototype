# CropCare backend

FastAPI implementation of `../frontend/API_CONTRACT.md`. **The model is a stand-in** that reads only the file name; replace `predict()` in `inference.py`.

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
SEED_DEMO=1 uvicorn main:app --port 8000            # PowerShell: $env:SEED_DEMO=1; uvicorn main:app --port 8000
pytest -q                                           # contract test
```

`SEED_DEMO=1` creates `demo@cropcare.app` / `Demo@1234`. The password is public, so never set it on a deployed server.

Optional variables: `CORS_ORIGINS` (comma separated), `PUBLIC_BASE_URL` (base of image links; set it behind a proxy), `SECRET_KEY`, `DATA_DIR`, `MAX_UPLOAD_SIZE_MB`.

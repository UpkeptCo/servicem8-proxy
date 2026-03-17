# ServiceM8 Proxy — Upkept Co

A lightweight Express server that acts as a CORS-friendly bridge between your Claude widget and the ServiceM8 API. Deploy it once to Render (free tier) and it runs permanently.

---

## Deploy to Render (free, ~5 minutes)

### Step 1 — Push to GitHub
1. Go to https://github.com/new and create a new repository called `servicem8-proxy`
2. Upload these two files: `server.js` and `package.json`
   - Click "Add file" → "Upload files" and drag both in
   - Click "Commit changes"

### Step 2 — Deploy on Render
1. Go to https://render.com and sign up (free)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub account and select the `servicem8-proxy` repo
4. Fill in the settings:
   - **Name:** servicem8-proxy
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
5. Click **"Create Web Service"**
6. Wait ~2 minutes for it to build and deploy
7. Copy your service URL — it will look like: `https://servicem8-proxy-xxxx.onrender.com`

### Step 3 — Update the Claude widget
Paste your Render URL into the Claude chat and the widget will be updated to point to your live proxy.

---

## API Reference

### POST /create-quote
Creates a client, contact, job (status: Quote), and line items in ServiceM8.

**Request body:**
```json
{
  "sm8_key": "your-servicem8-api-key",
  "client_name": "My Realty Plus",
  "contact_name": "Oliver Locke",
  "contact_phone": "0423 912 928",
  "contact_email": "oliver@myrealtyplus.com.au",
  "job_address": "123 Example St, East Perth WA 6004",
  "job_description": "Replace master bedroom bed frame...",
  "line_items": [
    { "description": "Labour", "qty": 5, "unit_price": 75 },
    { "description": "Disposal fee", "qty": 1, "unit_price": 35 }
  ]
}
```

**Response:**
```json
{ "success": true, "job_uuid": "abc-123", "company_uuid": "xyz-456" }
```

---

## Local testing
```bash
npm install
node server.js
# Server runs on http://localhost:3000
```

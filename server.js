const express = require('express');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

// Explicit CORS for all origins
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.json());

function sm8Auth(apiKey) {
  return 'Basic ' + Buffer.from(apiKey + ':').toString('base64');
}

async function sm8Post(apiKey, endpoint, body) {
  const res = await fetch(`https://api.servicem8.com/api_1.0/${endpoint}`, {
    method: 'POST',
    headers: {
      'Authorization': sm8Auth(apiKey),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(`SM8 ${endpoint} failed (${res.status}): ${text}`);
  return data;
}

app.get('/', (req, res) => res.json({ status: 'ok', service: 'ServiceM8 Proxy' }));

app.post('/create-quote', async (req, res) => {
  const {
    sm8_key, client_name, contact_name, contact_phone,
    contact_email, job_address, job_description, line_items
  } = req.body;

  if (!sm8_key) return res.status(400).json({ error: 'sm8_key is required' });

  try {
    const company = await sm8Post(sm8_key, 'company.json', { name: client_name });
    const company_uuid = company.uuid;

    const nameParts = (contact_name || '').trim().split(' ');
    await sm8Post(sm8_key, 'companycontact.json', {
      company_uuid,
      first: nameParts[0] || '',
      last: nameParts.slice(1).join(' ') || '',
      phone: contact_phone || '',
      email: contact_email || ''
    });

    const job = await sm8Post(sm8_key, 'job.json', {
      company_uuid,
      status: 'Quote',
      job_address: job_address || '',
      work_description: job_description || ''
    });
    const job_uuid = job.uuid;

    for (const item of (line_items || [])) {
      await sm8Post(sm8_key, 'jobmaterial.json', {
        job_uuid,
        name: item.description,
        quantity: item.qty,
        unit_price: item.unit_price,
        active: 1
      });
    }

    res.json({ success: true, job_uuid, company_uuid });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => console.log(`ServiceM8 proxy running on port ${PORT}`));

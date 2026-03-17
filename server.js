const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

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

// Health check
app.get('/', (req, res) => res.json({ status: 'ok', service: 'ServiceM8 Proxy' }));

// Create quote
app.post('/create-quote', async (req, res) => {
  const {
    sm8_key,
    client_name,
    contact_name,
    contact_phone,
    contact_email,
    job_address,
    job_description,
    line_items
  } = req.body;

  if (!sm8_key) return res.status(400).json({ error: 'sm8_key is required' });

  try {
    // 1. Create company
    const company = await sm8Post(sm8_key, 'company.json', { name: client_name });
    const company_uuid = company.uuid;

    // 2. Create contact
    const nameParts = (contact_name || '').trim().split(' ');
    const first = nameParts[0] || '';
    const last = nameParts.slice(1).join(' ') || '';
    await sm8Post(sm8_key, 'companycontact.json', {
      company_uuid,
      first,
      last,
      phone: contact_phone || '',
      email: contact_email || ''
    });

    // 3. Create job
    const job = await sm8Post(sm8_key, 'job.json', {
      company_uuid,
      status: 'Quote',
      job_address: job_address || '',
      work_description: job_description || ''
    });
    const job_uuid = job.uuid;

    // 4. Add line items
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

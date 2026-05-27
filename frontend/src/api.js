const BASE = '/api'

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Request failed')
  }
  return data
}

export async function recognize(imageBase64) {
  return request(BASE + '/recognize', {
    method: 'POST',
    body: JSON.stringify({ image: imageBase64 }),
  })
}

export async function register(data) {
  return request(BASE + '/register', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function fixName(kidId, correctedName) {
  return request(BASE + '/fix-name', {
    method: 'POST',
    body: JSON.stringify({ kid_id: kidId, corrected_name: correctedName }),
  })
}

export async function graduate(kidId) {
  return request(BASE + '/graduate', {
    method: 'POST',
    body: JSON.stringify({ kid_id: kidId }),
  })
}

export async function getTodayAttendance() {
  return request(BASE + '/attendance/today')
}

export async function searchKids(query) {
  return request(BASE + '/kids/search?q=' + encodeURIComponent(query))
}

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:5000'
const BACKEND_API_SECRET = process.env.BACKEND_API_SECRET || 'my-super-secret-api-key-12345'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const q = url.searchParams.get('q')

  if (!q) return new Response('Invalid query', { status: 400 })

  try {
    const res = await fetch(`${BACKEND_API_URL}/api/subreddits/search?q=${q}`, {
      headers: {
        'Authorization': `Bearer ${BACKEND_API_SECRET}`,
      },
    })

    if (!res.ok) {
      return new Response('Could not search', { status: res.status })
    }

    const results = await res.json()
    return new Response(JSON.stringify(results))
  } catch (error) {
    return new Response('Could not search', { status: 500 })
  }
}


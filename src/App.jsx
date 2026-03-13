import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const NINJA_KEY = 'YfmWRuBXwdnX8Fttmt1Dgzknuq4irHj5R6H2h3gE'
const GIPHY_KEY = 'G7zzymMkoqKjU52sRmW65NgRCwk4I8je'
const GEMINI_KEY = 'AIzaSyD612yNVwKrbhWygLuEMT1DSsNPnoIZgQI'

function App() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) {
      setError('Please enter an animal to explore.')
      setResult(null)
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    const encodedAnimal = encodeURIComponent(trimmed.toLowerCase())

    try {
      const [animalRes, wikiRes, giphyRes, geminiRes] = await Promise.all([
        fetch(`https://api.api-ninjas.com/v1/animals?name=${encodedAnimal}`, {
          headers: { 'X-Api-Key': NINJA_KEY },
        }),
        fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodedAnimal}`),
        fetch(`https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodedAnimal}&limit=10&rating=g`),
        fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `Write a fun 2-sentence story about a ${trimmed} in the wild. Make it vivid and exciting.`
              }]
            }]
          }),
        }),
      ])

      const animalJson = await animalRes.json()
      const wikiJson = await wikiRes.json()
      const giphyJson = await giphyRes.json()
      const geminiJson = await geminiRes.json()

      if (!Array.isArray(animalJson) || animalJson.length === 0) {
        throw new Error('No facts found for that animal. Try another name!')
      }

      const animalInfo = animalJson[0]

      const extract = typeof wikiJson.extract === 'string' ? wikiJson.extract : ''
      const sentences = extract.split('. ').filter(Boolean)
      const summary = sentences.slice(0, 2).join('. ')

      const gifs = Array.isArray(giphyJson.data) ? giphyJson.data : []
      const randomGif = gifs.length > 0 ? gifs[Math.floor(Math.random() * gifs.length)] : null
      const gifUrl = randomGif?.images?.original?.url || ''

      const storyText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text
        || `In the wild, the ${trimmed} lives a vivid and mysterious life.`

      const locationsArray = Array.isArray(animalInfo.locations) ? animalInfo.locations : []

      setResult({
        animalName: animalInfo.name || trimmed,
        summary: summary || extract || `A fascinating creature of the wild.`,
        gifUrl,
        story: storyText,
        facts: {
          diet: animalInfo.characteristics?.diet || 'Unknown',
          lifespan: animalInfo.characteristics?.lifespan || 'Unknown',
          weight: animalInfo.characteristics?.weight || 'Unknown',
          speed: animalInfo.characteristics?.top_speed || 'Unknown',
          locations: locationsArray.length > 0 ? locationsArray.join(', ') : 'Various regions',
          kingdom: animalInfo.taxonomy?.kingdom || 'Unknown',
        },
      })
    } catch (err) {
      setResult(null)
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0a0a0a',
      color: '#f9fafb',
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: '64px',
      paddingBottom: '64px',
      paddingLeft: '16px',
      paddingRight: '16px',
      boxSizing: 'border-box',
      fontFamily: '"DM Sans", system-ui, sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: '600px' }}>

        {/* Header */}
        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '36px', margin: 0, fontWeight: 700, letterSpacing: '-0.03em' }}>
            Animal Explorer
          </h1>
          <p style={{ marginTop: '8px', marginBottom: 0, color: '#6b7280', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.18em' }}>
            discover the wild
          </p>
        </div>

        {/* Search */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Search an animal (e.g. tiger, dolphin...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: '999px',
              border: '1px solid #222',
              backgroundColor: '#111',
              color: '#f9fafb',
              fontSize: '14px',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '12px 22px',
              borderRadius: '999px',
              border: 'none',
              backgroundColor: '#ffffff',
              color: '#000000',
              fontSize: '14px',
              fontWeight: 700,
              cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.7 : 1,
              whiteSpace: 'nowrap',
            }}
          >
            {loading ? 'Exploring...' : 'Explore'}
          </button>
        </form>

        {/* Status */}
        {error && <p style={{ fontSize: '13px', color: '#fca5a5', marginBottom: '16px' }}>{error}</p>}
        {!error && !result && !loading && (
          <p style={{ fontSize: '13px', color: '#4b5563', marginBottom: '16px' }}>
            Search any animal to explore facts, a GIF, and an AI story.
          </p>
        )}
        {loading && (
          <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '16px' }}>
            Exploring the wild... 🌿
          </p>
        )}

        {/* Result Card */}
        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              key={result.animalName.toLowerCase()}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              style={{
                backgroundColor: '#111',
                borderRadius: '20px',
                padding: '28px',
                border: '1px solid #1e1e1e',
                boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
              }}
            >
              {/* Animal Name + Summary */}
              <div style={{ marginBottom: '20px' }}>
                <h2 style={{ margin: 0, fontSize: '26px', fontWeight: 700, letterSpacing: '-0.02em', textTransform: 'capitalize' }}>
                  {result.animalName}
                </h2>
                <p style={{ marginTop: '10px', marginBottom: 0, fontSize: '14px', color: '#9ca3af', lineHeight: 1.6 }}>
                  {result.summary}
                </p>
              </div>

              {/* GIF */}
              {result.gifUrl && (
                <div style={{ overflow: 'hidden', borderRadius: '14px', marginBottom: '22px' }}>
                  <img
                    src={result.gifUrl}
                    alt={result.animalName}
                    style={{ width: '100%', height: '220px', objectFit: 'contain', display: 'block' }}
                  />
                </div>
              )}

              {/* AI Story */}
              <div style={{ marginBottom: '22px', backgroundColor: '#1a1a1a', borderRadius: '14px', padding: '18px', border: '1px solid #222' }}>
                <div style={{ fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#6b7280', marginBottom: '8px' }}>
                  ✦ AI Story
                </div>
                <p style={{ margin: 0, fontSize: '14px', color: '#e5e7eb', fontStyle: 'italic', lineHeight: 1.7 }}>
                  {result.story}
                </p>
              </div>

              {/* Facts Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                {[
                  { label: 'Diet', value: result.facts.diet },
                  { label: 'Lifespan', value: result.facts.lifespan },
                  { label: 'Weight', value: result.facts.weight },
                  { label: 'Top Speed', value: result.facts.speed },
                  { label: 'Locations', value: result.facts.locations },
                  { label: 'Kingdom', value: result.facts.kingdom },
                ].map((fact) => (
                  <div key={fact.label} style={{
                    backgroundColor: '#1a1a1a',
                    borderRadius: '12px',
                    padding: '14px',
                    border: '1px solid #222',
                  }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#6b7280', marginBottom: '6px' }}>
                      {fact.label}
                    </div>
                    <div style={{ fontSize: '13px', color: '#e5e7eb', lineHeight: 1.4 }}>
                      {fact.value}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default App
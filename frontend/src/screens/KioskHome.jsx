import { useRef, useEffect, useState, useCallback } from 'react'
import CameraFeed from '../components/CameraFeed'
import { recognize, searchKids } from '../api'

export default function KioskHome({ onSuccess, onRegister, onFixName, onAdmin }) {
  const cameraRef = useRef(null)
  const [sending, setSending] = useState(false)
  const [noMatchTime, setNoMatchTime] = useState(null)
  const [cameraError, setCameraError] = useState(false)
  const [showWrongName, setShowWrongName] = useState(false)
  const [nameQuery, setNameQuery] = useState('')
  const [nameResults, setNameResults] = useState([])
  const [searchingName, setSearchingName] = useState(false)

  useEffect(() => {
    let cancelled = false
    const interval = setInterval(async () => {
      if (!cameraRef.current || cancelled || sending) return
      setSending(true)
      try {
        const frame = cameraRef.current.captureFrame()
        if (!frame) return
        const result = await recognize(frame)
        if (result.kid) {
          onSuccess(result.kid)
          return
        }
        setNoMatchTime((prev) => (prev === null ? Date.now() : prev))
      } catch {
        // keep scanning silently
      } finally {
        if (!cancelled) setSending(false)
      }
    }, 1500)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [onSuccess, sending])

  const handleRetryCamera = useCallback(() => {
    setCameraError(false)
  }, [])

  const handleWrongNameSubmit = useCallback(async (e) => {
    e.preventDefault()
    if (!nameQuery.trim()) return
    setSearchingName(true)
    try {
      const kids = await searchKids(nameQuery.trim())
      setNameResults(kids)
    } catch {
      setNameResults([])
    } finally {
      setSearchingName(false)
    }
  }, [nameQuery])

  const showRegister = noMatchTime !== null && (Date.now() - noMatchTime) > 10000

  return (
    <div className="relative w-screen h-screen bg-gray-900 overflow-hidden flex flex-col items-center justify-center">
      {cameraError ? (
        <div className="flex flex-col items-center gap-4">
          <p className="text-red-400 text-xl">Camera unavailable</p>
          <button
            onClick={handleRetryCamera}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg text-lg min-h-[48px] active:bg-blue-700"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="relative w-full h-full flex items-center justify-center">
          <CameraFeed
            ref={cameraRef}
            width={640}
            height={480}
            mirrored
            onError={() => setCameraError(true)}
          />
          <div className="absolute top-8 left-0 right-0 text-center pointer-events-none">
            <p className="text-white text-2xl font-semibold drop-shadow-lg">
              Face the camera to check in
            </p>
          </div>
        </div>
      )}

      {showRegister && (
        <div className="absolute bottom-24 left-0 right-0 flex justify-center">
          <button
            onClick={onRegister}
            className="px-8 py-3 bg-green-700 text-white rounded-full text-lg font-medium min-h-[48px] active:bg-green-600 shadow-lg"
          >
            New student? Click here
          </button>
        </div>
      )}

      <button
        onClick={onAdmin}
        className="absolute bottom-4 left-4 text-sm text-gray-500 hover:text-gray-300 min-h-[48px]"
      >
        Admin
      </button>

      <div className="absolute bottom-4 right-4">
        {showWrongName ? (
          <form onSubmit={handleWrongNameSubmit} className="flex flex-col items-end gap-2">
            <input
              type="text"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder="Type correct name..."
              className="px-3 py-2 bg-gray-800 border border-gray-600 rounded text-white text-base w-64"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={searchingName || !nameQuery.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded text-sm min-h-[48px] disabled:opacity-50"
              >
                {searchingName ? 'Searching...' : 'Search'}
              </button>
              <button
                type="button"
                onClick={() => { setShowWrongName(false); setNameQuery(''); setNameResults([]) }}
                className="px-4 py-2 bg-gray-700 text-white rounded text-sm min-h-[48px]"
              >
                Cancel
              </button>
            </div>
            {nameResults.length > 0 && (
              <ul className="bg-gray-800 border border-gray-600 rounded w-full mt-1">
                {nameResults.map((kid) => (
                  <li key={kid.id}>
                    <button
                      type="button"
                      onClick={() => onFixName(kid)}
                      className="w-full text-left px-3 py-2 text-white text-sm hover:bg-gray-700 min-h-[48px]"
                    >
                      {kid.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {nameResults.length === 0 && nameQuery.trim() && !searchingName && (
              <p className="text-gray-500 text-xs mt-1">No matches found</p>
            )}
          </form>
        ) : (
          <button
            onClick={() => setShowWrongName(true)}
            className="text-sm text-gray-500 hover:text-gray-300 min-h-[48px]"
          >
            Wrong name?
          </button>
        )}
      </div>
    </div>
  )
}

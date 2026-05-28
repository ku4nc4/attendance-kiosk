import { useState, useEffect, useCallback } from 'react'
import { getTodayAttendance, searchKids } from '../api'

const CLASS_GROUPS = ['PG', 'TK', 'SD12', 'SD34', 'SD56']
const CLASS_COLORS = {
  PG: 'bg-purple-600',
  TK: 'bg-blue-600',
  SD12: 'bg-green-600',
  SD34: 'bg-yellow-600',
  SD56: 'bg-red-600',
}

export default function AdminDashboard({ onLogout }) {
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [attendanceList, setAttendanceList] = useState([])
  const [attendanceCount, setAttendanceCount] = useState(0)
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!authenticated) return
    getTodayAttendance()
      .then((data) => {
        const list = Array.isArray(data) ? data : (data.records || data.students || [])
        setAttendanceList(list)
        setAttendanceCount(data.count ?? list.length)
      })
      .catch(() => {
        setAttendanceList([])
        setAttendanceCount(0)
      })
  }, [authenticated])

  const handleLogin = useCallback((e) => {
    e.preventDefault()
    if (password === 'admin123') {
      setAuthenticated(true)
      setError('')
    } else {
      setError('Wrong password')
    }
  }, [password])

  const handleSearch = useCallback(async (e) => {
    e.preventDefault()
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const results = await searchKids(query.trim())
      setSearchResults(results)
    } catch {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [query])

  const classCounts = {}
  CLASS_GROUPS.forEach((cls) => { classCounts[cls] = 0 })
  attendanceList.forEach((item) => {
    const k = item.class || item.class_name || ''
    if (classCounts[k] !== undefined) classCounts[k]++
  })

  if (!authenticated) {
    return (
      <div className="w-screen h-screen bg-gray-900 flex flex-col items-center justify-center gap-6 px-4">
        <h1 className="text-3xl font-bold text-white">Admin</h1>
        <form onSubmit={handleLogin} className="w-full max-w-sm flex flex-col gap-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white text-xl min-h-[52px]"
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            className="w-full px-8 py-4 bg-blue-700 text-white rounded-xl text-lg font-medium min-h-[48px] active:bg-blue-600"
          >
            Unlock
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="w-screen min-h-screen bg-gray-900 flex flex-col p-6 gap-6 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        <button
          onClick={onLogout}
          className="px-6 py-3 bg-gray-700 text-white rounded-xl text-lg min-h-[48px] active:bg-gray-600"
        >
          Back to kiosk
        </button>
      </div>

      <div className="bg-gray-800 rounded-xl p-6">
        <p className="text-green-400 text-2xl font-bold">Today: {attendanceCount} checked in</p>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {CLASS_GROUPS.map((cls) => (
          <div
            key={cls}
            className={`${CLASS_COLORS[cls]} rounded-xl p-4 text-center text-white`}
          >
            <p className="text-2xl font-bold">{classCounts[cls] || 0}</p>
            <p className="text-sm opacity-80">{cls}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSearch} className="flex gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search kids by name..."
          className="flex-1 px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white text-lg min-h-[52px]"
        />
        <button
          type="submit"
          disabled={searching}
          className="px-6 py-3 bg-blue-700 text-white rounded-xl text-lg min-h-[48px] disabled:opacity-40 active:bg-blue-600"
        >
          {searching ? '...' : 'Search'}
        </button>
      </form>

      <div className="flex flex-col gap-2">
        <h2 className="text-xl text-white font-semibold">Today's Attendance</h2>
        <div className="bg-gray-800 rounded-xl overflow-hidden">
          {attendanceList.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No attendance records yet</p>
          ) : (
            <table className="w-full text-white">
              <thead>
                <tr className="bg-gray-700 text-left">
                  <th className="px-4 py-3 text-sm">Name</th>
                  <th className="px-4 py-3 text-sm">Class</th>
                  <th className="px-4 py-3 text-sm">Time</th>
                </tr>
              </thead>
              <tbody>
                {attendanceList.map((item, i) => (
                  <tr key={item.id || i} className="border-t border-gray-700">
                    <td className="px-4 py-3 text-lg">{item.name || item.kid_name || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold text-white ${CLASS_COLORS[item.class || item.class_name] || 'bg-gray-600'}`}>
                        {item.class || item.class_name || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400">{item.time || item.check_in_time || item.created_at || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {searchResults.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-xl text-white font-semibold">Search Results</h2>
          <div className="bg-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-white">
              <thead>
                <tr className="bg-gray-700 text-left">
                  <th className="px-4 py-3 text-sm">Name</th>
                  <th className="px-4 py-3 text-sm">Class</th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map((kid) => (
                  <tr key={kid.id} className="border-t border-gray-700">
                    <td className="px-4 py-3 text-lg">{kid.name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold text-white ${CLASS_COLORS[kid.class] || 'bg-gray-600'}`}>
                        {kid.class}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

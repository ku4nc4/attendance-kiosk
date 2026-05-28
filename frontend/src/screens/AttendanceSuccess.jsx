import { useState, useEffect, useCallback } from 'react'
import { getTodayAttendance, graduate } from '../api'

const CLASS_COLORS = {
  PG: 'bg-purple-600',
  TK: 'bg-blue-600',
  SD12: 'bg-green-600',
  SD34: 'bg-yellow-600',
  SD56: 'bg-red-600',
}

export default function AttendanceSuccess({ kid, onDone, onGraduate, onFixName }) {
  const [countdown, setCountdown] = useState(3)
  const [attendanceCount, setAttendanceCount] = useState(null)
  const [cancelled, setCancelled] = useState(false)

  useEffect(() => {
    getTodayAttendance()
      .then((data) => setAttendanceCount(data.count ?? data.length ?? 0))
      .catch(() => setAttendanceCount(0))
  }, [])

  useEffect(() => {
    if (cancelled) return
    if (countdown <= 0) {
      onDone()
      return
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown, cancelled, onDone])

  const handleScreenClick = useCallback(() => {
    setCancelled(true)
  }, [])

  const handleGraduate = useCallback(async () => {
    try {
      await graduate(kid.id)
      alert(`${kid.name} graduated!`)
      onGraduate(kid.id)
    } catch (e) {
      alert('Failed to graduate: ' + e.message)
    }
  }, [kid, onGraduate])

  const classColor = CLASS_COLORS[kid.class] || 'bg-gray-600'

  return (
    <div
      className="w-screen h-screen bg-gray-900 flex flex-col items-center justify-center gap-6 px-4"
      onClick={handleScreenClick}
    >
      <div className="text-8xl">✅</div>

      <h1 className="text-4xl font-bold text-white text-center">{kid.name}</h1>

      <span className={`px-4 py-1 rounded-full text-white text-lg font-semibold ${classColor}`}>
        {kid.class}
      </span>

      <p className="text-green-400 text-2xl">Checked in today!</p>

      {attendanceCount !== null && (
        <p className="text-gray-400 text-xl">Today: {attendanceCount} checked in</p>
      )}

      <button
        onClick={(e) => { e.stopPropagation(); handleGraduate() }}
        className="mt-4 px-8 py-4 bg-indigo-700 text-white rounded-xl text-lg font-medium min-h-[48px] active:bg-indigo-600 w-full max-w-md"
      >
        Graduated to next class?
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onFixName(kid) }}
        className="px-8 py-4 bg-gray-700 text-white rounded-xl text-lg font-medium min-h-[48px] active:bg-gray-600 w-full max-w-md"
      >
        Wrong name? Tap to fix
      </button>

      {!cancelled && (
        <p className="text-gray-500 text-base mt-4">
          Returning to kiosk in {countdown}s...
        </p>
      )}
    </div>
  )
}

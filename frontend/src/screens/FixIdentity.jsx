import { useState, useCallback } from 'react'
import { fixName, recognize } from '../api'

const CLASS_COLORS = {
  PG: 'bg-purple-600',
  TK: 'bg-blue-600',
  SD12: 'bg-green-600',
  SD34: 'bg-yellow-600',
  SD56: 'bg-red-600',
}

export default function FixIdentity({ kid, onComplete, onCancel }) {
  const [correctedName, setCorrectedName] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSaveRetrain = useCallback(async () => {
    if (!correctedName.trim()) return
    setSaving(true)
    try {
      await fixName(kid.id, correctedName.trim())
      alert('Name updated!')
      onComplete()
    } catch (e) {
      alert('Failed to update name: ' + e.message)
    } finally {
      setSaving(false)
    }
  }, [kid.id, correctedName, onComplete])

  const handleJustMark = useCallback(async () => {
    setSaving(true)
    try {
      await recognize('')
      onComplete()
    } catch {
      onComplete()
    } finally {
      setSaving(false)
    }
  }, [onComplete])

  const classColor = CLASS_COLORS[kid.class] || 'bg-gray-600'

  return (
    <div className="w-screen h-screen bg-gray-900 flex flex-col items-center justify-center gap-6 px-4">
      <h2 className="text-3xl font-bold text-white">Is this you?</h2>

      <p className="text-4xl font-bold text-white">{kid.name}</p>

      <span className={`px-4 py-1 rounded-full text-white text-lg font-semibold ${classColor}`}>
        {kid.class}
      </span>

      <div className="w-full max-w-md flex flex-col gap-4 mt-4">
        <label className="text-gray-400 text-lg">No, my name is...</label>
        <input
          type="text"
          value={correctedName}
          onChange={(e) => setCorrectedName(e.target.value)}
          placeholder="Enter correct name"
          className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white text-xl min-h-[52px]"
        />

        <button
          onClick={handleSaveRetrain}
          disabled={!correctedName.trim() || saving}
          className="w-full px-8 py-4 bg-green-700 text-white rounded-xl text-lg font-medium min-h-[48px] disabled:opacity-40 active:bg-green-600"
        >
          {saving ? 'Saving...' : 'Save & Retrain'}
        </button>

        <button
          onClick={handleJustMark}
          disabled={saving}
          className="w-full px-8 py-4 bg-blue-700 text-white rounded-xl text-lg font-medium min-h-[48px] disabled:opacity-40 active:bg-blue-600"
        >
          That was correct, just mark me
        </button>

        <button
          onClick={onCancel}
          className="w-full px-8 py-4 bg-gray-700 text-white rounded-xl text-lg font-medium min-h-[48px] active:bg-gray-600"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

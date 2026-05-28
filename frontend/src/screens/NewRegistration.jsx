import { useRef, useState, useCallback, useEffect } from 'react'
import CameraFeed from '../components/CameraFeed'
import FaceStrip from '../components/FaceStrip'
import { register } from '../api'

const STEPS = ['front', 'left', 'right']
const STEP_LABELS = {
  front: 'Look straight at the camera',
  left: 'Turn your head to the left',
  right: 'Turn your head to the right',
}

const CLASS_OPTIONS = ['PG', 'TK', 'SD12', 'SD34', 'SD56']
const CLASS_COLORS = {
  PG: 'bg-purple-600',
  TK: 'bg-blue-600',
  SD12: 'bg-green-600',
  SD34: 'bg-yellow-600',
  SD56: 'bg-red-600',
}

export default function NewRegistration({ onComplete, onCancel }) {
  const cameraRef = useRef(null)
  const [phase, setPhase] = useState('capture')
  const [currentStep, setCurrentStep] = useState(0)
  const [countdown, setCountdown] = useState(null)
  const [images, setImages] = useState({ front: null, left: null, right: null })
  const [retakeMode, setRetakeMode] = useState(null)
  const [name, setName] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [registering, setRegistering] = useState(false)

  const startCountdown = useCallback((stepIdx) => {
    setCurrentStep(stepIdx)
    setRetakeMode(null)
    setCountdown(3)
  }, [])

  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) {
      setCountdown(null)
      const frame = cameraRef.current?.captureFrame()
      if (frame) {
        const pose = STEPS[currentStep]
        setImages((prev) => ({ ...prev, [pose]: frame }))
        if (currentStep < STEPS.length - 1) {
          startCountdown(currentStep + 1)
        } else {
          setPhase('preview')
        }
      } else {
        startCountdown(currentStep)
      }
      return
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown, currentStep, startCountdown])

  useEffect(() => {
    startCountdown(0)
  }, [startCountdown])

  const handleRetake = useCallback((pose) => {
    const idx = STEPS.indexOf(pose)
    if (idx !== -1) {
      setRetakeMode(pose)
      setPhase('capture')
      startCountdown(idx)
    }
  }, [startCountdown])

  const handleRetakeFromPreview = useCallback((pose) => {
    const idx = STEPS.indexOf(pose)
    if (idx !== -1) {
      setRetakeMode(pose)
      setPhase('capture')
      startCountdown(idx)
    }
  }, [startCountdown])

  const handleRegister = useCallback(async () => {
    if (!name.trim() || !selectedClass || !images.front || !images.left || !images.right) return
    setRegistering(true)
    try {
      const kid = await register({
        name: name.trim(),
        birth_year: parseInt(birthYear, 10) || null,
        class: selectedClass,
        images: [images.front, images.left, images.right],
      })
      onComplete(kid)
    } catch (e) {
      alert('Registration failed: ' + e.message)
    } finally {
      setRegistering(false)
    }
  }, [name, birthYear, selectedClass, images, onComplete])

  const allCaptured = images.front && images.left && images.right
  const formComplete = name.trim() && selectedClass && allCaptured

  return (
    <div className="w-screen h-screen bg-gray-900 flex flex-col items-center justify-center gap-6 px-4 overflow-y-auto">
      <button
        onClick={onCancel}
        className="absolute top-4 left-4 px-4 py-2 bg-gray-700 text-white rounded-lg text-lg min-h-[48px] active:bg-gray-600"
      >
        Cancel
      </button>

      <h2 className="text-2xl font-bold text-white">New Registration</h2>

      <div className="w-full max-w-lg flex flex-col items-center gap-4">
        {phase === 'capture' && (
          <>
            <div className="relative">
              <CameraFeed ref={cameraRef} width={480} height={360} mirrored />
            </div>

            {countdown !== null && (
              <p className="text-yellow-400 text-6xl font-bold">{countdown > 0 ? countdown : ''}</p>
            )}

            <p className="text-white text-xl font-medium">
              {STEP_LABELS[STEPS[currentStep]]}
            </p>

            <p className="text-gray-400 text-sm">
              Step {currentStep + 1} of 3
            </p>

            {retakeMode && (
              <button
                onClick={() => startCountdown(currentStep)}
                className="px-6 py-3 bg-yellow-700 text-white rounded-lg text-lg min-h-[48px] active:bg-yellow-600"
              >
                Retake {STEP_LABELS[retakeMode]}
              </button>
            )}
          </>
        )}

        {phase === 'preview' && (
          <>
            <FaceStrip poses={images} onRetake={handleRetakeFromPreview} retakeMode={null} />

            <div className="w-full max-w-md flex flex-col gap-4 mt-4">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white text-xl min-h-[52px]"
              />

              <input
                type="number"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="Birth year (e.g. 2018)"
                className="w-full px-4 py-4 bg-gray-800 border border-gray-600 rounded-xl text-white text-xl min-h-[52px]"
              />

              <div className="grid grid-cols-3 gap-3">
                {CLASS_OPTIONS.map((cls) => (
                  <button
                    key={cls}
                    onClick={() => setSelectedClass(cls)}
                    className={`px-4 py-4 rounded-xl text-white text-lg font-semibold min-h-[52px] transition-all ${
                      selectedClass === cls
                        ? `${CLASS_COLORS[cls]} ring-4 ring-white`
                        : `${CLASS_COLORS[cls]} opacity-60`
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>

              <button
                onClick={handleRegister}
                disabled={!formComplete || registering}
                className="w-full px-8 py-4 bg-green-700 text-white rounded-xl text-xl font-bold min-h-[52px] disabled:opacity-40 active:bg-green-600 mt-2"
              >
                {registering ? 'Registering...' : 'Register'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

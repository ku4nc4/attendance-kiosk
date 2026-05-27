import { useRef, useEffect, useImperativeHandle, forwardRef, useState } from 'react'

const CameraFeed = forwardRef(({ onCapture, width = 640, height = 480, mirrored = true }, ref) => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width, height } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
        setLoading(false)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Camera access denied')
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
      }
    }
  }, [width, height])

  useImperativeHandle(ref, () => ({
    captureFrame() {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas) return null
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (mirrored) {
        ctx.translate(width, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(video, 0, 0, width, height)
      return canvas.toDataURL('image/jpeg', 0.8)
    },
  }))

  if (error) {
    return (
      <div className="flex items-center justify-center bg-gray-800 rounded-lg" style={{ width, height }}>
        <p className="text-red-400 text-center px-4">{error}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center bg-gray-800 rounded-lg" style={{ width, height }}>
        <p className="text-gray-400">Starting camera...</p>
      </div>
    )
  }

  return (
    <div className="relative" style={{ width, height }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover rounded-lg ${mirrored ? '-scale-x-100' : ''}`}
      />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
})

CameraFeed.displayName = 'CameraFeed'
export default CameraFeed

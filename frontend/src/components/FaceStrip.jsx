const POSE_LABELS = { front: 'Front', left: 'Left', right: 'Right' }

export default function FaceStrip({ poses, onRetake, retakeMode }) {
  return (
    <div className="flex justify-center gap-6">
      {['front', 'left', 'right'].map((pose) => {
        const image = poses[pose]
        const isHighlighted = retakeMode === pose

        return (
          <div key={pose} className="flex flex-col items-center gap-2">
            <button
              onClick={() => image && onRetake(pose)}
              disabled={!image}
              className={`
                w-24 h-24 rounded-full border-2 overflow-hidden flex items-center justify-center
                transition-all duration-200
                ${image ? 'border-green-500 cursor-pointer hover:border-green-400' : 'border-gray-600 border-dashed cursor-default'}
                ${isHighlighted ? 'ring-4 ring-yellow-400' : ''}
              `}
            >
              {image ? (
                <img src={image} alt={POSE_LABELS[pose]} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl text-gray-500">📷</span>
              )}
            </button>
            <span className={`text-sm font-medium ${isHighlighted ? 'text-yellow-400' : 'text-gray-400'}`}>
              {POSE_LABELS[pose]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

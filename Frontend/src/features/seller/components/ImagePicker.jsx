import { useEffect, useRef, useState } from "react"
import { ImagePlus, X } from "lucide-react"

const MAX_IMAGES = 7
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"]

const Preview = ({ file, onRemove }) => {
  const image = useRef(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return (
    <li className="relative aspect-3/4 bg-line">
      <img ref={image} alt={file.name} className="h-full w-full object-cover" />
      <button type="button" className="absolute top-1 right-1 grid size-8 place-items-center bg-white" aria-label={`Remove ${file.name}`} onClick={onRemove}>
        <X size={16} />
      </button>
    </li>
  )
}

/** Keeps the files in the parent. Checks here match the server so nobody uploads for nothing. */
const ImagePicker = ({ files, onChange }) => {
  const [problem, setProblem] = useState(null)
  const [isOver, setIsOver] = useState(false)

  const add = (list) => {
    const chosen = Array.from(list)
    const valid = chosen.filter((file) => TYPES.includes(file.type) && file.size <= MAX_BYTES)
    const next = [...files, ...valid]
    if (valid.length < chosen.length) setProblem("Some files were left out. Use JPG, PNG, WebP or AVIF, up to 5 MB each.")
    else if (next.length > MAX_IMAGES) setProblem(`Only the first ${MAX_IMAGES} photos were kept.`)
    else setProblem(null)
    onChange(next.slice(0, MAX_IMAGES))
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">Photos, {files.length} of {MAX_IMAGES}</p>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {files.map((file, index) => (
          <Preview key={`${file.name}-${file.lastModified}-${index}`} file={file} onRemove={() => onChange(files.filter((_, position) => position !== index))} />
        ))}
        {files.length < MAX_IMAGES && (
          <li className="aspect-3/4">
            <label
              className={`flex h-full cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-2 text-center text-sm transition-colors hover:border-ink has-focus-visible:border-ink ${isOver ? "border-camel bg-sand text-night" : "border-line bg-white"}`}
              onDragOver={(event) => { event.preventDefault(); setIsOver(true) }}
              onDragLeave={() => setIsOver(false)}
              onDrop={(event) => { event.preventDefault(); setIsOver(false); add(event.dataTransfer.files) }}
            >
              <ImagePlus size={22} /> Add photos
              <input type="file" accept={TYPES.join(",")} multiple className="sr-only" onChange={(event) => { add(event.target.files); event.target.value = "" }} />
            </label>
          </li>
        )}
      </ul>
      {problem && <p role="alert" className="mt-2 text-sm text-danger">{problem}</p>}
    </div>
  )
}

export default ImagePicker

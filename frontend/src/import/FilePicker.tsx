import { FileUp } from 'lucide-react'
import { useId, useState } from 'react'
import { cn } from '@/lib/utils'

/** Feld zum Auswählen oder Hineinziehen einer CSV-Datei */
export function FilePicker({ onFile, disabled }: { onFile: (file: File) => void; disabled?: boolean }) {
  const id = useId()
  const [dragging, setDragging] = useState(false)

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        const file = e.dataTransfer.files[0]
        if (file && !disabled) onFile(file)
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors hover:bg-accent/50',
        dragging && 'border-primary bg-accent/50',
        disabled && 'pointer-events-none opacity-50',
      )}
    >
      <FileUp className="size-8 text-muted-foreground" />
      <span className="font-medium">CSV-Datei auswählen</span>
      <span className="text-sm text-muted-foreground">oder hierher ziehen</span>
      <input
        id={id}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Zurücksetzen, damit dieselbe Datei erneut gewählt werden kann
          e.target.value = ''
          if (file) onFile(file)
        }}
      />
    </label>
  )
}

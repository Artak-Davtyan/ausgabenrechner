import { Check, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useDeleteCategory, useSaveCategory, type Category } from '@/api/categories'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { CategoryBadge } from './CategoryBadge'
import { CATEGORY_COLORS, CATEGORY_ICONS } from './category-style'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Zu bearbeitende Kategorie; ohne Angabe wird eine neue angelegt */
  category?: Category
}

export function CategoryDialog({ open, onOpenChange, category }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-4 translate-y-0 sm:top-[50%] sm:translate-y-[-50%]">
        {open && <CategoryDialogBody category={category} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CategoryDialogBody({ category, onClose }: { category?: Category; onClose: () => void }) {
  const save = useSaveCategory()
  const remove = useDeleteCategory()
  const [name, setName] = useState(category?.name ?? '')
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0])
  const [icon, setIcon] = useState(category?.icon ?? 'tag')
  const [nameError, setNameError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isEdit = category !== undefined

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim() === '') {
      setNameError('Bitte einen Namen eingeben')
      return
    }
    setNameError(null)
    save.mutate(
      { id: category?.id, input: { name: name.trim(), color, icon } },
      {
        onSuccess: () => {
          toast.success(isEdit ? 'Kategorie geändert' : 'Kategorie angelegt')
          onClose()
        },
      },
    )
  }

  function handleDelete() {
    if (!category) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    remove.mutate(category.id, {
      onSuccess: () => {
        toast.success('Kategorie gelöscht')
        onClose()
      },
    })
  }

  const error = save.error ?? remove.error
  const apiError = error instanceof ApiError ? error : null
  const errorMessage = apiError?.fieldErrors.name ?? apiError?.message ?? (error ? 'Unbekannter Fehler' : null)

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Kategorie bearbeiten' : 'Neue Kategorie'}</DialogTitle>
        <DialogDescription className="sr-only">Name, Farbe und Icon der Kategorie</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="flex items-end gap-3">
          <CategoryBadge color={color} icon={icon} className="size-10" />
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="category-name">Name</Label>
            <Input
              id="category-name"
              maxLength={50}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={nameError ? true : undefined}
            />
          </div>
        </div>
        {nameError && <p className="-mt-3 text-sm text-destructive">{nameError}</p>}

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Farbe</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Farbe ${c}`}
                aria-pressed={c === color}
                onClick={() => setColor(c)}
                className={cn(
                  'flex size-8 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-background',
                  c === color && 'ring-2 ring-foreground',
                )}
                style={{ backgroundColor: c }}
              >
                {c === color && <Check className="size-4" />}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Icon</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {Object.entries(CATEGORY_ICONS).map(([key, Icon]) => (
              <button
                key={key}
                type="button"
                aria-label={`Icon ${key}`}
                aria-pressed={key === icon}
                onClick={() => setIcon(key)}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-md border transition-colors hover:bg-accent',
                  key === icon && 'border-foreground bg-accent ring-1 ring-foreground',
                )}
              >
                <Icon className="size-5" />
              </button>
            ))}
          </div>
        </fieldset>

        {errorMessage && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        <DialogFooter className="gap-2">
          {isEdit && (
            <Button
              type="button"
              variant={confirmDelete ? 'destructive' : 'outline'}
              onClick={handleDelete}
              disabled={remove.isPending}
              className="sm:mr-auto"
            >
              <Trash2 />
              {confirmDelete ? 'Wirklich löschen?' : 'Löschen'}
            </Button>
          )}
          <Button type="submit" disabled={save.isPending}>
            Speichern
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

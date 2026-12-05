import { Link } from 'react-router'
import { useState, type FormEvent, type ReactNode } from 'react'
import type { Category } from '@/api/categories'
import type { ExpenseInput } from '@/api/expenses'
import { CategoryBadge } from '@/categories/CategoryBadge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { todayIso } from '@/lib/dates'
import { centsToInput, parseAmountToCents } from '@/lib/money'
import { cn } from '@/lib/utils'

export interface ExpenseFormValues {
  amountCents?: number
  description?: string
  categoryId?: number
  date?: string
  note?: string | null
}

interface Props {
  categories: Category[]
  initial?: ExpenseFormValues
  /** Fehlermeldung vom Server */
  serverError?: string | null
  serverFieldErrors?: Record<string, string>
  onSubmit: (input: ExpenseInput) => void
  formId: string
  /** Buttons am Ende des Formulars (Speichern, Löschen) */
  children?: ReactNode
}

export function ExpenseForm({
  categories,
  initial,
  serverError,
  serverFieldErrors = {},
  onSubmit,
  formId,
  children,
}: Props) {
  const [amount, setAmount] = useState(initial?.amountCents ? centsToInput(initial.amountCents) : '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [categoryId, setCategoryId] = useState<number | undefined>(initial?.categoryId)
  // Datum ist optional: bleibt das Feld leer, gilt das vorgeschlagene Datum
  const suggestedDate = initial?.date ?? todayIso()
  const [date, setDate] = useState(suggestedDate)
  const [note, setNote] = useState(initial?.note ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountCents = parseAmountToCents(amount)
    const newErrors: Record<string, string> = {}
    if (amountCents === null) newErrors.amountCents = 'Bitte einen gültigen Betrag eingeben, z. B. 12,99'
    if (description.trim() === '') newErrors.description = 'Bitte angeben, wofür oder wo, z. B. Rewe'
    if (categoryId === undefined) newErrors.categoryId = 'Bitte eine Kategorie wählen'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    onSubmit({
      amountCents: amountCents!,
      description: description.trim(),
      categoryId: categoryId!,
      date: date || suggestedDate,
      note: note.trim() === '' ? null : note.trim(),
    })
  }

  const fieldError = (field: string) => errors[field] ?? serverFieldErrors[field]

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${formId}-amount`}>Betrag</Label>
        <div className="relative">
          <Input
            id={`${formId}-amount`}
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={fieldError('amountCents') ? true : undefined}
            className="h-14 pr-10 text-right text-3xl font-semibold tabular-nums md:text-3xl"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-2xl text-muted-foreground">
            €
          </span>
        </div>
        {fieldError('amountCents') && <p className="text-sm text-destructive">{fieldError('amountCents')}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${formId}-description`}>Beschreibung</Label>
        <Input
          id={`${formId}-description`}
          placeholder="z. B. Rewe, Netflix, Miete"
          autoComplete="off"
          enterKeyHint="next"
          maxLength={100}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={fieldError('description') ? true : undefined}
        />
        {fieldError('description') && <p className="text-sm text-destructive">{fieldError('description')}</p>}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Kategorie</legend>
        {categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Noch keine Kategorien.{' '}
            <Link to="/einstellungen" className="underline underline-offset-4">
              Kategorie anlegen
            </Link>
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {categories.map((category) => {
              const selected = category.id === categoryId
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategoryId(category.id)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border p-2 text-xs transition-colors hover:bg-accent',
                    selected && 'border-foreground bg-accent font-medium ring-1 ring-foreground',
                  )}
                >
                  <CategoryBadge color={category.color} icon={category.icon} />
                  <span className="w-full truncate">{category.name}</span>
                </button>
              )
            })}
          </div>
        )}
        {fieldError('categoryId') && <p className="text-sm text-destructive">{fieldError('categoryId')}</p>}
      </fieldset>

      <div className="grid grid-cols-1 items-start gap-3 min-[380px]:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${formId}-date`}>
            Datum <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${formId}-date`}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-[380px]:w-40"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${formId}-note`}>
            Notiz <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${formId}-note`}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      {serverError && Object.keys(serverFieldErrors).length === 0 && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}
      {children}
    </form>
  )
}

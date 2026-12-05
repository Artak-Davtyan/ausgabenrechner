import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useCategories } from '@/api/categories'
import { useDeleteExpense, useSaveExpense, type Expense, type ExpenseInput } from '@/api/expenses'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ApiError } from '@/lib/api'
import { formatCents } from '@/lib/money'
import { ExpenseForm } from './ExpenseForm'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Zu bearbeitende Ausgabe; ohne Angabe wird eine neue angelegt */
  expense?: Expense
  /** Vorgeschlagenes Datum für eine neue Ausgabe (Standard: heute) */
  defaultDate?: string
}

const FORM_ID = 'expense-form'

export function ExpenseDialog({ open, onOpenChange, expense, defaultDate }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-4 translate-y-0 pb-0 sm:top-[50%] sm:translate-y-[-50%]">
        {/* Inhalt wird bei jedem Öffnen neu aufgebaut, damit das Formular leer bzw. aktuell ist */}
        {open && <ExpenseDialogBody expense={expense} defaultDate={defaultDate} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ExpenseDialogBody({
  expense,
  defaultDate,
  onClose,
}: {
  expense?: Expense
  defaultDate?: string
  onClose: () => void
}) {
  const categories = useCategories()
  const save = useSaveExpense()
  const remove = useDeleteExpense()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isEdit = expense !== undefined

  function handleSubmit(input: ExpenseInput) {
    save.mutate(
      { id: expense?.id, input },
      {
        onSuccess: () => {
          toast.success(isEdit ? 'Ausgabe geändert' : `${formatCents(input.amountCents)} gespeichert`)
          onClose()
        },
      },
    )
  }

  function handleDelete() {
    if (!expense) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    remove.mutate(expense.id, {
      onSuccess: () => {
        toast.success('Ausgabe gelöscht')
        onClose()
      },
    })
  }

  const error = save.error ?? remove.error
  const apiError = error instanceof ApiError ? error : null

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Ausgabe bearbeiten' : 'Neue Ausgabe'}</DialogTitle>
        <DialogDescription className="sr-only">Betrag, Beschreibung, Kategorie und optional Datum und Notiz</DialogDescription>
      </DialogHeader>

      {categories.isPending && <p className="text-sm text-muted-foreground">Kategorien werden geladen …</p>}
      {categories.isError && <p className="text-sm text-destructive">Kategorien konnten nicht geladen werden</p>}
      {categories.data && (
        <ExpenseForm
          formId={FORM_ID}
          categories={categories.data}
          initial={expense ?? { date: defaultDate }}
          onSubmit={handleSubmit}
          serverError={error ? (apiError?.message ?? 'Unbekannter Fehler') : null}
          serverFieldErrors={apiError?.fieldErrors}
        >
          {/* Buttons bleiben unten sichtbar, auch wenn das Formular auf kleinen Bildschirmen scrollt */}
          <DialogFooter className="sticky bottom-0 -mx-6 gap-2 border-t bg-background px-6 pt-4 pb-6">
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
            <Button type="submit" size="lg" disabled={save.isPending}>
              Speichern
            </Button>
          </DialogFooter>
        </ExpenseForm>
      )}
    </>
  )
}

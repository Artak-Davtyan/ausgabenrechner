import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useDeleteAllExpenses } from '@/api/expenses'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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

/** Wort, das zur Bestätigung eingetippt werden muss */
const CONFIRM_WORD = 'LÖSCHEN'

export function DeleteExpensesCard() {
  const [open, setOpen] = useState(false)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daten</CardTitle>
        <CardDescription>
          Löscht alle deine Ausgaben, auch die importierten. Kategorien und Konto bleiben erhalten.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setOpen(true)}>
          <Trash2 />
          Alle Ausgaben löschen
        </Button>
      </CardContent>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-4 translate-y-0 sm:top-[50%] sm:translate-y-[-50%]">
          {open && <ConfirmBody onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function ConfirmBody({ onClose }: { onClose: () => void }) {
  const deleteAll = useDeleteAllExpenses()
  const [confirmation, setConfirmation] = useState('')
  const confirmed = confirmation.trim().toUpperCase() === CONFIRM_WORD

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!confirmed) return
    deleteAll.mutate(undefined, {
      onSuccess: ({ deleted }) => {
        toast.success(deleted === 1 ? '1 Ausgabe gelöscht' : `${deleted} Ausgaben gelöscht`)
        onClose()
      },
      onError: () => toast.error('Löschen hat nicht geklappt, bitte noch einmal versuchen'),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Alle Ausgaben löschen?</DialogTitle>
        <DialogDescription>
          Das lässt sich nicht rückgängig machen. Zum Bestätigen <span className="font-semibold text-foreground">{CONFIRM_WORD}</span> eintippen.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor="delete-confirmation">Bestätigung</Label>
        <Input
          id="delete-confirmation"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          autoComplete="off"
          autoFocus
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Abbrechen
        </Button>
        <Button type="submit" variant="destructive" disabled={!confirmed || deleteAll.isPending}>
          <Trash2 />
          Endgültig löschen
        </Button>
      </DialogFooter>
    </form>
  )
}

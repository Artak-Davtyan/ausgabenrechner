import { ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useCategories, type Category } from '@/api/categories'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CategoryBadge } from './CategoryBadge'
import { CategoryDialog } from './CategoryDialog'

export function CategoriesCard() {
  const categories = useCategories()
  const [dialog, setDialog] = useState<{ open: boolean; category?: Category }>({ open: false })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kategorien</CardTitle>
        <CardDescription>Tippe auf eine Kategorie, um Name, Farbe oder Icon zu ändern.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {categories.isPending && <p className="text-sm text-muted-foreground">Wird geladen …</p>}
        {categories.isError && <p className="text-sm text-destructive">Kategorien konnten nicht geladen werden</p>}
        {categories.data && categories.data.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {categories.data.map((category) => (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => setDialog({ open: true, category })}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/60"
                >
                  <CategoryBadge color={category.color} icon={category.icon} className="size-8" />
                  <span className="flex-1 truncate">{category.name}</span>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Button variant="outline" className="self-start" onClick={() => setDialog({ open: true })}>
          <Plus />
          Neue Kategorie
        </Button>
      </CardContent>
      <CategoryDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        category={dialog.category}
      />
    </Card>
  )
}

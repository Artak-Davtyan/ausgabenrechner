import { LogOut } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useMe } from '@/auth/use-me'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function SettingsPage() {
  const { logout } = useAuth()
  const me = useMe()

  return (
    <>
      <PageHeader title="Einstellungen" />
      <Card>
        <CardHeader>
          <CardTitle>Konto</CardTitle>
          <CardDescription>
            {me.isPending && 'Wird geladen …'}
            {me.isError && 'Konto konnte nicht geladen werden'}
            {me.data && <>Angemeldet als <span className="font-medium text-foreground">{me.data.email}</span></>}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={logout}>
            <LogOut />
            Abmelden
          </Button>
        </CardContent>
      </Card>
    </>
  )
}

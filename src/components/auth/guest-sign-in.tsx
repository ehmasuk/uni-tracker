import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

type GuestSignInProps = {
  signInAction: () => Promise<void>
}

export function GuestSignIn({ signInAction }: GuestSignInProps) {
  return (
    <Alert>
      <AlertDescription>
        Your data is saved only in this browser. Sign in with Google to keep it safe.
      </AlertDescription>
      <AlertAction>
        <form action={signInAction}>
          <Button type="submit" size="sm">
            Sign in with Google
          </Button>
        </form>
      </AlertAction>
    </Alert>
  )
}

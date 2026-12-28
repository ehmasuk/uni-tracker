import { auth } from "@/auth"
import { AccountMenu } from "@/components/auth/account-menu"
import { GuestSignIn } from "@/components/auth/guest-sign-in"
import { Button } from "@/components/ui/button"
import {
  deleteAccountAction,
  signInWithGoogle,
  signOutAction,
} from "@/server/actions/auth"

export default async function Page() {
  const session = await auth()

  return (
    <div className="flex min-h-svh flex-col gap-4 p-6">
      <div className="flex justify-end">
        {session?.user ? (
          <AccountMenu
            name={session.user.name}
            email={session.user.email}
            signOutAction={signOutAction}
            deleteAccountAction={deleteAccountAction}
          />
        ) : (
          <GuestSignIn signInAction={signInWithGoogle} />
        )}
      </div>
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">Project ready!</h1>
          <p>You may now add components and start building.</p>
          <p>We&apos;ve already added the button component for you.</p>
          <Button className="mt-2">Button</Button>
        </div>
      </div>
    </div>
  )
}

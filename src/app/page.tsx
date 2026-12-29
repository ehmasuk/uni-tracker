import { auth } from "@/auth"
import { AccountMenu } from "@/components/auth/account-menu"
import { GuestSignIn } from "@/components/auth/guest-sign-in"
import { TrackerWorkspace } from "@/components/table/tracker-workspace"
import {
  deleteAccountAction,
  signInWithGoogle,
  signOutAction,
} from "@/server/actions/auth"

export default async function Page() {
  const session = await auth()

  return (
    <TrackerWorkspace
      authControls={
        session?.user ? (
          <AccountMenu
            name={session.user.name}
            email={session.user.email}
            signOutAction={signOutAction}
            deleteAccountAction={deleteAccountAction}
          />
        ) : null
      }
      banner={
        session?.user ? null : <GuestSignIn signInAction={signInWithGoogle} />
      }
      session={session}
    />
  )
}

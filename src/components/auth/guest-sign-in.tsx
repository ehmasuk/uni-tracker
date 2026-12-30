"use client"

import { useFormStatus } from "react-dom"

import { Spinner } from "@/components/ui/spinner"

type GuestSignInProps = {
  signInAction: () => Promise<void>
}

function SignInButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition-colors outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30 disabled:pointer-events-none disabled:opacity-70"
    >
      {pending ? <Spinner className="size-3.5" /> : null}
      {pending ? "Signing in..." : "Sign in with Google"}
    </button>
  )
}

export function GuestSignIn({ signInAction }: GuestSignInProps) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="hidden text-[11px] text-slate-400 lg:inline">
        Saved in this browser only
      </span>
      <form action={signInAction}>
        <SignInButton />
      </form>
    </div>
  )
}

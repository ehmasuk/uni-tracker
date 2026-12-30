type GuestSignInProps = {
  signInAction: () => Promise<void>
}

export function GuestSignIn({ signInAction }: GuestSignInProps) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="hidden text-[11px] text-slate-400 lg:inline">
        Saved in this browser only
      </span>
      <form action={signInAction}>
        <button
          type="submit"
          className="inline-flex h-7 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition-colors outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
        >
          Sign in with Google
        </button>
      </form>
    </div>
  )
}

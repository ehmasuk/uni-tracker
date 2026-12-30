"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ChevronDownIcon, Logout01Icon } from "@hugeicons/core-free-icons"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"

type AccountMenuProps = {
  name?: string | null
  email?: string | null
  signOutAction: () => Promise<void>
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name ?? email ?? "U").trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function AccountMenu({
  name,
  email,
  signOutAction,
}: AccountMenuProps) {
  const [isSigningOut, setIsSigningOut] = React.useState(false)

  async function handleSignOut() {
    if (isSigningOut) return
    setIsSigningOut(true)
    try {
      await signOutAction()
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            className="flex h-8 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-2 pl-1 text-xs font-medium text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30 disabled:pointer-events-none disabled:opacity-70"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-700">
              {isSigningOut ? (
                <Spinner className="size-3.5 text-indigo-600" />
              ) : (
                getInitials(name, email)
              )}
            </span>
            <span className="hidden max-w-[140px] truncate lg:inline">
              {isSigningOut ? "Signing out..." : (name ?? email ?? "Account")}
            </span>
            <HugeiconsIcon
              icon={ChevronDownIcon}
              strokeWidth={2}
              className="size-3.5 shrink-0 text-slate-400"
            />
          </button>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-2">
            <div className="flex flex-col gap-0.5">
              {name ? (
                <span className="text-[13px] font-semibold text-slate-800">
                  {name}
                </span>
              ) : null}
              {email ? (
                <span className="text-xs font-normal text-slate-400">
                  {email}
                </span>
              ) : null}
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => void handleSignOut()}
          disabled={isSigningOut}
          className="text-slate-700"
        >
          {isSigningOut ? (
            <Spinner className="size-4 text-slate-400" />
          ) : (
            <HugeiconsIcon
              icon={Logout01Icon}
              strokeWidth={1.8}
              className="size-4 text-slate-400"
            />
          )}
          {isSigningOut ? "Signing out..." : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

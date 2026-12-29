"use server"

import { signIn, signOut } from "@/auth"
import { requireUserId } from "@/server/auth"
import { prisma } from "@/server/db"

export async function signInWithGoogle() {
  await signIn("google")
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" })
}

export async function deleteAccountAction() {
  const userId = await requireUserId()

  await prisma.$transaction([
    prisma.status.deleteMany({ where: { userId } }),
    prisma.column.deleteMany({ where: { userId } }),
    prisma.application.deleteMany({ where: { userId } }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.account.deleteMany({ where: { userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ])

  await signOut({ redirectTo: "/" })
}

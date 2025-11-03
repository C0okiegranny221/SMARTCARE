"use client"

import type { User } from "firebase/auth"
import { Button } from "@/components/ui/button"

interface DashboardNavProps {
  user: User
  onLogout: () => Promise<void>
}

export default function DashboardNav({ user, onLogout }: DashboardNavProps) {
  const handleLogout = async () => {
    await onLogout()
  }

  return (
    <nav className="bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
            {user.email?.[0].toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-foreground">Care Companion</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Button
          onClick={handleLogout}
          variant="outline"
          className="text-foreground border-border hover:bg-muted bg-transparent"
        >
          Logout
        </Button>
      </div>
    </nav>
  )
}

"use client"

import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import DashboardNav from "@/components/dashboard-nav"
import MedicationReminders from "@/components/medication-reminders"
import InteractionLogs from "@/components/interaction-logs"
import LocationTracker from "@/components/location-tracker"
import HelpSupport from "@/components/help-support"
import FacialRecognition from "@/components/facial-recognition"
import VoiceNotes from "@/components/voice-notes"
import { useState } from "react"

export default function DashboardPage() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("overview")

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav user={user} onLogout={logout} />

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Welcome back</h1>
          <p className="text-muted-foreground">Manage care and support for your loved one</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <button
            onClick={() => setActiveTab("overview")}
            className={`p-4 rounded-lg font-medium transition-all ${
              activeTab === "overview" ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("medications")}
            className={`p-4 rounded-lg font-medium transition-all ${
              activeTab === "medications"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Medications
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`p-4 rounded-lg font-medium transition-all ${
              activeTab === "logs" ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Logs
          </button>
          <button
            onClick={() => setActiveTab("recognition")}
            className={`p-4 rounded-lg font-medium transition-all ${
              activeTab === "recognition"
                ? "bg-primary text-primary-foreground"
                : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Recognition
          </button>
          <button
            onClick={() => setActiveTab("voice")}
            className={`p-4 rounded-lg font-medium transition-all ${
              activeTab === "voice" ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Voice Notes
          </button>
          <button
            onClick={() => setActiveTab("support")}
            className={`p-4 rounded-lg font-medium transition-all ${
              activeTab === "support" ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
            }`}
          >
            Support
          </button>
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <MedicationReminders />
            <LocationTracker />
          </div>
        )}

        {activeTab === "medications" && <MedicationReminders />}
        {activeTab === "logs" && <InteractionLogs />}
        {activeTab === "recognition" && <FacialRecognition />}
        {activeTab === "voice" && <VoiceNotes />}
        {activeTab === "support" && <HelpSupport />}
      </main>
    </div>
  )
}

"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"
import { db } from "@/lib/firebase"
import { collection, addDoc, query, where, getDocs, deleteDoc, doc } from "firebase/firestore"

interface Log {
  id: string
  activity: string
  notes: string
  timestamp: Date
}

export default function InteractionLogs() {
  const { user } = useAuth()
  const [logs, setLogs] = useState<Log[]>([])
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    activity: "",
    notes: "",
  })

  useEffect(() => {
    if (user) {
      loadLogs()
    }
  }, [user])

  const loadLogs = async () => {
    if (!user) return
    try {
      const q = query(collection(db, "logs"), where("userId", "==", user.uid))
      const snapshot = await getDocs(q)
      const logsData = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate() || new Date(),
        }))
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()) as Log[]
      setLogs(logsData)
    } catch (error) {
      console.error("Error loading logs:", error)
    }
  }

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !formData.activity) return

    try {
      await addDoc(collection(db, "logs"), {
        userId: user.uid,
        activity: formData.activity,
        notes: formData.notes,
        timestamp: new Date(),
      })
      setFormData({ activity: "", notes: "" })
      setShowForm(false)
      loadLogs()
    } catch (error) {
      console.error("Error adding log:", error)
    }
  }

  const handleDeleteLog = async (id: string) => {
    try {
      await deleteDoc(doc(db, "logs", id))
      loadLogs()
    } catch (error) {
      console.error("Error deleting log:", error)
    }
  }

  return (
    <Card className="p-6 bg-card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">Daily Interaction Logs</h2>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          {showForm ? "Cancel" : "Log Activity"}
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleAddLog} className="mb-6 p-4 bg-muted rounded-lg space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Activity</label>
            <select
              value={formData.activity}
              onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
              required
            >
              <option value="">Select an activity</option>
              <option>Meal</option>
              <option>Exercise</option>
              <option>Social Activity</option>
              <option>Doctor Visit</option>
              <option>Therapy Session</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any additional details..."
              className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
              rows={3}
            />
          </div>
          <Button type="submit" className="w-full bg-primary hover:bg-primary/90">
            Log Activity
          </Button>
        </form>
      )}

      <div className="space-y-3">
        {logs.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No logs yet</p>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="p-4 bg-background rounded-lg border border-border hover:border-primary/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{log.activity}</p>
                  <p className="text-sm text-muted-foreground mt-1">{log.notes}</p>
                  <p className="text-xs text-muted-foreground mt-2">{log.timestamp.toLocaleString()}</p>
                </div>
                <Button
                  onClick={() => handleDeleteLog(log.id)}
                  variant="outline"
                  className="text-destructive border-destructive hover:bg-destructive/10"
                >
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

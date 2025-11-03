"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/lib/auth-context"
import { db } from "@/lib/firebase"
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore"

interface Medication {
  id: string
  name: string
  dosage: string
  time: string
  frequency: string
  taken: boolean
}

export default function MedicationReminders() {
  const { user } = useAuth()
  const [medications, setMedications] = useState<Medication[]>([])
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    dosage: "",
    time: "",
    frequency: "daily",
  })

  useEffect(() => {
    if (user) {
      loadMedications()
    }
  }, [user])

  const loadMedications = async () => {
    if (!user) return
    try {
      const q = query(collection(db, "medications"), where("userId", "==", user.uid))
      const snapshot = await getDocs(q)
      const meds = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Medication[]
      setMedications(meds)
    } catch (error) {
      console.error("Error loading medications:", error)
    }
  }

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !formData.name || !formData.dosage || !formData.time) return

    try {
      await addDoc(collection(db, "medications"), {
        userId: user.uid,
        ...formData,
        taken: false,
        createdAt: new Date(),
      })
      setFormData({ name: "", dosage: "", time: "", frequency: "daily" })
      setShowForm(false)
      loadMedications()
    } catch (error) {
      console.error("Error adding medication:", error)
    }
  }

  const handleToggleTaken = async (id: string, taken: boolean) => {
    try {
      await updateDoc(doc(db, "medications", id), { taken: !taken })
      loadMedications()
    } catch (error) {
      console.error("Error updating medication:", error)
    }
  }

  const handleDeleteMedication = async (id: string) => {
    try {
      await deleteDoc(doc(db, "medications", id))
      loadMedications()
    } catch (error) {
      console.error("Error deleting medication:", error)
    }
  }

  return (
    <Card className="p-6 bg-card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">Medications</h2>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          {showForm ? "Cancel" : "Add Medication"}
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleAddMedication} className="mb-6 p-4 bg-muted rounded-lg space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Medication Name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Aspirin"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Dosage</label>
              <Input
                value={formData.dosage}
                onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                placeholder="e.g., 500mg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Time</label>
              <Input
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Frequency</label>
              <select
                value={formData.frequency}
                onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
              >
                <option>daily</option>
                <option>twice daily</option>
                <option>three times daily</option>
                <option>as needed</option>
              </select>
            </div>
          </div>
          <Button type="submit" className="w-full bg-primary hover:bg-primary/90">
            Add Medication
          </Button>
        </form>
      )}

      <div className="space-y-3">
        {medications.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No medications added yet</p>
        ) : (
          medications.map((med) => (
            <div
              key={med.id}
              className="flex items-center justify-between p-4 bg-background rounded-lg border border-border hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center gap-4 flex-1">
                <input
                  type="checkbox"
                  checked={med.taken}
                  onChange={() => handleToggleTaken(med.id, med.taken)}
                  className="w-5 h-5 rounded border-border cursor-pointer"
                />
                <div>
                  <p
                    className={`font-semibold ${med.taken ? "line-through text-muted-foreground" : "text-foreground"}`}
                  >
                    {med.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {med.dosage} • {med.time} • {med.frequency}
                  </p>
                </div>
              </div>
              <Button
                onClick={() => handleDeleteMedication(med.id)}
                variant="outline"
                className="text-destructive border-destructive hover:bg-destructive/10"
              >
                Delete
              </Button>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { db } from "@/lib/firebase"
import { collection, addDoc, query, where, getDocs, deleteDoc, doc } from "firebase/firestore"
import { useAuth } from "@/lib/auth-context"
import { Trash2, Play, Pause } from "lucide-react"
import { getStorage, ref, uploadBytes, getBytes } from "firebase/storage"

interface VoiceNote {
  id: string
  timestamp: Date
  duration: number
  audioPath: string
}

export default function VoiceNotes() {
  const { user } = useAuth()
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioPlayersRef = useRef<{ [key: string]: HTMLAudioElement }>({})
  const [isRecording, setIsRecording] = useState(false)
  const [notes, setNotes] = useState<VoiceNote[]>([])
  const [recordingTime, setRecordingTime] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    loadVoiceNotes()
  }, [user])

  useEffect(() => {
    return () => {
      Object.values(audioPlayersRef.current).forEach((audio) => {
        audio.pause()
        audio.src = ""
      })
    }
  }, [])

  const loadVoiceNotes = async () => {
    if (!user) return
    try {
      const q = query(collection(db, "voiceNotes"), where("userId", "==", user.uid))
      const snapshot = await getDocs(q)
      const loadedNotes: VoiceNote[] = []
      snapshot.forEach((doc) => {
        const data = doc.data()
        loadedNotes.push({
          id: doc.id,
          timestamp: data.timestamp?.toDate() || new Date(),
          duration: data.duration || 0,
          audioPath: data.audioPath || "",
        })
      })
      setNotes(loadedNotes.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()))
    } catch (err) {
      console.error("[v0] Error loading voice notes:", err)
      setError("Failed to load voice notes")
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []
      setRecordingTime(0)
      setError(null)

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data)
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        await saveVoiceNote(audioBlob)
        stream.getTracks().forEach((track) => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1)
      }, 1000)
    } catch (err) {
      setError("Unable to access microphone. Please check permissions.")
      console.error("Microphone error:", err)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }

  const saveVoiceNote = async (audioBlob: Blob) => {
    if (!user) return
    try {
      const storage = getStorage()
      const timestamp = new Date().getTime()
      const audioRef = ref(storage, `voiceNotes/${user.uid}/${timestamp}.webm`)

      await uploadBytes(audioRef, audioBlob)

      // Store metadata in Firestore with Storage reference
      await addDoc(collection(db, "voiceNotes"), {
        userId: user.uid,
        timestamp: new Date(),
        duration: recordingTime,
        audioPath: `voiceNotes/${user.uid}/${timestamp}.webm`,
      })
      await loadVoiceNotes()
    } catch (err) {
      setError("Failed to save voice note")
      console.error("Save error:", err)
    }
  }

  const deleteNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, "voiceNotes", id))
      await loadVoiceNotes()
    } catch (err) {
      setError("Failed to delete note")
      console.error("Delete error:", err)
    }
  }

  const togglePlayback = async (noteId: string, audioPath: string) => {
    if (playingId === noteId) {
      // Stop playing
      if (audioPlayersRef.current[noteId]) {
        audioPlayersRef.current[noteId].pause()
      }
      setPlayingId(null)
    } else {
      // Stop any currently playing audio
      if (playingId && audioPlayersRef.current[playingId]) {
        audioPlayersRef.current[playingId].pause()
      }

      if (!audioPlayersRef.current[noteId]) {
        try {
          const storage = getStorage()
          const audioRef = ref(storage, audioPath)
          console.log("[v0] Loading audio from path:", audioPath)
          const audioBytes = await getBytes(audioRef)
          const audioBlob = new Blob([audioBytes], { type: "audio/webm" })
          const audioUrl = URL.createObjectURL(audioBlob)

          const audio = new Audio()
          audio.crossOrigin = "anonymous"

          audio.onerror = () => {
            console.error("[v0] Audio playback error for note:", noteId)
            setError("Failed to play audio note")
            setPlayingId(null)
          }

          audio.onended = () => setPlayingId(null)

          audio.src = audioUrl
          audio.load()

          audioPlayersRef.current[noteId] = audio
        } catch (err) {
          console.error("[v0] Error loading audio:", err)
          setError("Failed to load audio note. Check Firebase Storage configuration.")
          return
        }
      }

      const playPromise = audioPlayersRef.current[noteId].play()
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setPlayingId(noteId)
          })
          .catch((err) => {
            console.error("[v0] Play error:", err)
            setError("Failed to play audio note")
            setPlayingId(null)
          })
      } else {
        setPlayingId(noteId)
      }
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>Voice Notes</CardTitle>
        <CardDescription>Record and save voice notes throughout the day</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {isRecording && (
              <div className="flex items-center gap-2 flex-1">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                <span className="text-sm font-medium text-foreground">Recording: {formatTime(recordingTime)}</span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            {!isRecording ? (
              <Button onClick={startRecording} className="bg-primary hover:bg-primary/90">
                Start Recording
              </Button>
            ) : (
              <Button onClick={stopRecording} variant="destructive">
                Stop Recording
              </Button>
            )}
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <h3 className="font-semibold text-foreground mb-3">Today's Notes ({notes.length})</h3>
          {notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No voice notes yet. Start recording to create one.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {notes.map((note) => (
                <div key={note.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {note.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                    <p className="text-xs text-muted-foreground">Duration: {formatTime(note.duration)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => togglePlayback(note.id, note.audioPath)}>
                      {playingId === note.id ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteNote(note.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { db } from "@/lib/firebase"
import { collection, query, where, getDocs } from "firebase/firestore"
import { useAuth } from "@/lib/auth-context"
import { flattenFaceData, resizeFaceImage } from "@/lib/face-utils"

export default function FacialRecognition() {
  const { user } = useAuth()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isRecognizing, setIsRecognizing] = useState(false)
  const [isRegistering, setIsRegistering] = useState(false)
  const [registeredFaces, setRegisteredFaces] = useState(0)
  const [recognitionResult, setRecognitionResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [personName, setPersonName] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    loadRegisteredFaces()
  }, [user])

  const loadRegisteredFaces = async () => {
    if (!user) return
    try {
      const q = query(collection(db, "faceRegistrations"), where("userId", "==", user.uid))
      const snapshot = await getDocs(q)
      setRegisteredFaces(snapshot.size)
    } catch (err) {
      console.error("Error loading faces:", err)
    }
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch (err) {
      setError("Unable to access camera. Please check permissions.")
      console.error("Camera error:", err)
    }
  }

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
      tracks.forEach((track) => track.stop())
    }
  }

  const captureFace = async () => {
    if (!canvasRef.current || !videoRef.current) return

    const context = canvasRef.current.getContext("2d")
    if (!context) return

    try {
      setIsLoading(true)
      context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height)

      // Resize and flatten face data
      const resizedData = resizeFaceImage(canvasRef.current, 100, 100)
      const faceDescriptor = flattenFaceData(resizedData)

      if (isRegistering) {
        if (!personName.trim()) {
          setError("Please enter a name for this face")
          setIsLoading(false)
          return
        }
        await registerFace(faceDescriptor)
      } else {
        await recognizeFace(faceDescriptor)
      }
    } catch (err) {
      setError("Failed to process face image")
      console.error("Capture error:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const registerFace = async (faceDescriptor: number[]) => {
    if (!user) return
    try {
      const response = await fetch("/api/face/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          faceData: faceDescriptor,
          personName: personName.trim(),
        }),
      })

      const data = await response.json()
      if (response.ok) {
        setRecognitionResult(`Face registered for ${personName}!`)
        setPersonName("")
        await loadRegisteredFaces()
        setTimeout(() => setRecognitionResult(null), 3000)
      } else {
        setError(data.error || "Failed to register face")
      }
    } catch (err) {
      setError("Failed to register face")
      console.error("Registration error:", err)
    }
  }

  const recognizeFace = async (faceDescriptor: number[]) => {
    if (!user) return
    try {
      const response = await fetch("/api/face/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          faceData: faceDescriptor,
        }),
      })

      const data = await response.json()
      if (data.recognized) {
        setRecognitionResult(`Welcome ${data.personName}! (Confidence: ${(data.confidence * 100).toFixed(1)}%)`)
      } else {
        setRecognitionResult("Face not recognized. Please register first.")
      }
      setTimeout(() => setRecognitionResult(null), 3000)
    } catch (err) {
      setError("Failed to recognize face")
      console.error("Recognition error:", err)
    }
  }

  const handleStartRecognition = async () => {
    setIsRecognizing(true)
    setIsRegistering(false)
    setError(null)
    await startCamera()
  }

  const handleStartRegistration = async () => {
    setIsRegistering(true)
    setIsRecognizing(false)
    setError(null)
    setPersonName("")
    await startCamera()
  }

  const handleStop = () => {
    stopCamera()
    setIsRecognizing(false)
    setIsRegistering(false)
    setRecognitionResult(null)
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>Facial Recognition</CardTitle>
        <CardDescription>Register and recognize faces using advanced face detection</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {recognitionResult && (
          <Alert className="bg-green-50 border-green-200">
            <AlertDescription className="text-green-800">{recognitionResult}</AlertDescription>
          </Alert>
        )}

        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={handleStartRecognition}
            disabled={isRecognizing || isRegistering || isLoading}
            className="bg-primary hover:bg-primary/90"
          >
            Start Recognition
          </Button>
          <Button
            onClick={handleStartRegistration}
            disabled={isRecognizing || isRegistering || isLoading}
            variant="outline"
          >
            Register Face
          </Button>
          {(isRecognizing || isRegistering) && (
            <Button onClick={handleStop} variant="destructive">
              Stop
            </Button>
          )}
        </div>

        {(isRecognizing || isRegistering) && (
          <div className="space-y-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full rounded-lg bg-black"
              style={{ maxHeight: "400px" }}
            />
            <canvas ref={canvasRef} className="hidden" width={640} height={480} />

            {isRegistering && (
              <Input
                type="text"
                placeholder="Enter person's name"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                className="bg-input border-border"
              />
            )}

            <Button onClick={captureFace} disabled={isLoading} className="w-full bg-accent hover:bg-accent/90">
              {isLoading ? "Processing..." : isRegistering ? "Capture & Register" : "Capture & Recognize"}
            </Button>
          </div>
        )}

        <div className="pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Registered faces: <span className="font-semibold text-foreground">{registeredFaces}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

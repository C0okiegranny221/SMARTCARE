import { type NextRequest, NextResponse } from "next/server"
import { initializeApp, getApps } from "firebase/app"
import { getFirestore, collection, query, where, getDocs } from "firebase/firestore"
import { knnClassify } from "@/lib/knn-algorithm"

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const db = getFirestore(app)

export async function POST(request: NextRequest) {
  try {
    const { userId, faceData } = await request.json()

    if (!userId || !faceData) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!Array.isArray(faceData) || faceData.length === 0) {
      return NextResponse.json({ error: "Invalid face data" }, { status: 400 })
    }

    // Get all registered faces for this user
    const q = query(
      collection(db, "faceRegistrations"),
      where("userId", "==", userId),
      where("type", "==", "registered"),
    )
    const snapshot = await getDocs(q)

    if (snapshot.empty) {
      return NextResponse.json({
        recognized: false,
        message: "No registered faces found",
      })
    }

    // Prepare training data
    const trainData = snapshot.docs.map((doc) => ({
      descriptor: doc.data().faceDescriptor,
      label: doc.data().personName,
      userId: doc.data().userId,
    }))

    // Use KNN to classify
    const result = knnClassify(trainData, faceData, 5)

    if (!result) {
      return NextResponse.json({
        recognized: false,
        message: "Could not classify face",
      })
    }

    // Consider it recognized if confidence is above threshold
    const threshold = 0.6
    const recognized = result.confidence > threshold

    return NextResponse.json({
      recognized,
      personName: result.label,
      confidence: result.confidence,
      message: recognized ? `Recognized: ${result.label}` : "Face not recognized",
    })
  } catch (error) {
    console.error("[v0] Face recognition error:", error)
    return NextResponse.json({ error: "Failed to recognize face" }, { status: 500 })
  }
}

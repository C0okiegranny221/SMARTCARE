import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, personName, faceData } = body

    if (!userId || !personName || !faceData) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // ✅ Send request to your Python backend
    const pythonApiUrl = process.env.PYTHON_API_URL || "http://localhost:8000/register-face"

    const response = await fetch(pythonApiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, personName, faceData }),
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error("Python API error:", errText)
      return NextResponse.json(
        { error: "Python API error", details: errText },
        { status: response.status }
      )
    }

    const result = await response.json()

    return NextResponse.json({
      success: true,
      pythonResponse: result,
      message: "Face registered successfully through Python API",
    })
  } catch (error) {
    console.error("[Next.js] Error in /api/register-face:", error)
    return NextResponse.json(
      { error: "Failed to connect to Python API" },
      { status: 500 }
    )
  }
}

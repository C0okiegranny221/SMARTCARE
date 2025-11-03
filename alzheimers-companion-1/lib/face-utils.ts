export async function loadFaceApiModels() {
  // Load face-api models from CDN
  const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/"

  try {
    // Models are loaded dynamically in the component
    return true
  } catch (error) {
    console.error("Error loading face models:", error)
    return false
  }
}

export function resizeFaceImage(canvas: HTMLCanvasElement, width = 100, height = 100): Uint8ClampedArray {
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not get canvas context")

  // Create a temporary canvas for resizing
  const tempCanvas = document.createElement("canvas")
  tempCanvas.width = width
  tempCanvas.height = height
  const tempCtx = tempCanvas.getContext("2d")
  if (!tempCtx) throw new Error("Could not get temp canvas context")

  tempCtx.drawImage(canvas, 0, 0, width, height)
  const imageData = tempCtx.getImageData(0, 0, width, height)

  return imageData.data
}

export function flattenFaceData(imageData: Uint8ClampedArray): number[] {
  const flattened: number[] = []
  // Convert RGBA to grayscale and flatten
  for (let i = 0; i < imageData.length; i += 4) {
    const r = imageData[i]
    const g = imageData[i + 1]
    const b = imageData[i + 2]
    // Convert to grayscale using luminosity method
    const gray = 0.299 * r + 0.587 * g + 0.114 * b
    flattened.push(gray)
  }
  return flattened
}

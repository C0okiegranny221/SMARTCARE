export interface FaceDescriptor {
  descriptor: number[]
  label: string
  userId: string
}

export function euclideanDistance(v1: number[], v2: number[]): number {
  if (v1.length !== v2.length) {
    throw new Error("Vectors must have the same length")
  }

  let sum = 0
  for (let i = 0; i < v1.length; i++) {
    const diff = v1[i] - v2[i]
    sum += diff * diff
  }

  return Math.sqrt(sum)
}

export function knnClassify(
  trainData: FaceDescriptor[],
  testDescriptor: number[],
  k = 5,
): { label: string; confidence: number } | null {
  if (trainData.length === 0) {
    return null
  }

  // Calculate distances to all training samples
  const distances = trainData.map((item) => ({
    distance: euclideanDistance(testDescriptor, item.descriptor),
    label: item.label,
  }))

  // Sort by distance and get top k
  const topK = distances.sort((a, b) => a.distance - b.distance).slice(0, k)

  // Count label frequencies
  const labelCounts: { [key: string]: number } = {}
  topK.forEach((item) => {
    labelCounts[item.label] = (labelCounts[item.label] || 0) + 1
  })

  // Find the most common label
  let maxCount = 0
  let bestLabel = ""
  Object.entries(labelCounts).forEach(([label, count]) => {
    if (count > maxCount) {
      maxCount = count
      bestLabel = label
    }
  })

  // Calculate confidence as average distance of top k
  const avgDistance = topK.reduce((sum, item) => sum + item.distance, 0) / k
  const confidence = Math.max(0, 1 - avgDistance / 100) // Normalize confidence

  return { label: bestLabel, confidence }
}

export function normalizeFaceData(faceArray: Uint8ClampedArray | number[]): number[] {
  const normalized: number[] = []
  for (let i = 0; i < faceArray.length; i++) {
    normalized.push(faceArray[i] / 255) // Normalize to 0-1 range
  }
  return normalized
}

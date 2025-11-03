"use client"

import { useState, useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"
import { db } from "@/lib/firebase"
import { collection, addDoc } from "firebase/firestore"

interface Location {
  id: string
  latitude: number
  longitude: number
  address: string
  timestamp: Date
}

export default function LocationTracker() {
  const { user } = useAuth()
  const [location, setLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<any>(null)

  useEffect(() => {
    if (location && mapContainer.current && !map.current) {
      initializeMap(location.latitude, location.longitude)
    }
  }, [location])

  const initializeMap = (lat: number, lng: number) => {
    if (!mapContainer.current) return

    const script = document.createElement("script")
    script.src = "https://cdn.maptiler.com/maptiler-sdk/v2/maptiler-sdk.umd.js"
    script.async = true
    script.onload = () => {
      const link = document.createElement("link")
      link.href = "https://cdn.maptiler.com/maptiler-sdk/v2/maptiler-sdk.css"
      link.rel = "stylesheet"
      document.head.appendChild(link)

      // @ts-ignore
      const maptilersdk = window.maptilersdk
      maptilersdk.config.apiKey = "oWRxiawD1WfiefP1Gf0F"

      // @ts-ignore
      map.current = new maptilersdk.Map({
        container: mapContainer.current,
        style: "https://api.maptiler.com/maps/streets/style.json?key=oWRxiawD1WfiefP1Gf0F",
        center: [lng, lat],
        zoom: 15,
      })

      // @ts-ignore
      new maptilersdk.Marker({ color: "#FF0000" }).setLngLat([lng, lat]).addTo(map.current)
    }
    document.head.appendChild(script)
  }

  const handleGetLocation = async () => {
    setLoading(true)
    setError("")

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser")
      setLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords

        try {
          const response = await fetch(
            `https://api.maptiler.com/geocoding/${longitude},${latitude}.json?key=oWRxiawD1WfiefP1Gf0F`,
          )
          const data = await response.json()
          const address = data.features?.[0]?.place_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`

          if (user) {
            await addDoc(collection(db, "locations"), {
              userId: user.uid,
              latitude,
              longitude,
              address,
              timestamp: new Date(),
            })
          }

          setLocation({
            id: Date.now().toString(),
            latitude,
            longitude,
            address,
            timestamp: new Date(),
          })
        } catch (err) {
          console.error("Error reverse geocoding:", err)
          setLocation({
            id: Date.now().toString(),
            latitude,
            longitude,
            address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            timestamp: new Date(),
          })
        } finally {
          setLoading(false)
        }
      },
      (err) => {
        setError("Unable to retrieve location. Please enable location services.")
        setLoading(false)
      },
    )
  }

  return (
    <Card className="p-6 bg-card">
      <h2 className="text-2xl font-bold text-foreground mb-6">Location Tracker</h2>

      <Button
        onClick={handleGetLocation}
        disabled={loading}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground mb-4"
      >
        {loading ? "Getting Location..." : "Get Current Location"}
      </Button>

      {error && <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm mb-4">{error}</div>}

      {location && (
        <div className="space-y-4">
          <div
            ref={mapContainer}
            className="w-full h-64 rounded-lg border border-border overflow-hidden"
            style={{ minHeight: "300px" }}
          />

          <div className="p-4 bg-background rounded-lg border border-border">
            <p className="font-semibold text-foreground mb-2">Current Location</p>
            <p className="text-sm text-muted-foreground mb-1">{location.address}</p>
            <p className="text-xs text-muted-foreground mb-3">
              Coordinates: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            </p>
            <p className="text-xs text-muted-foreground">{location.timestamp.toLocaleString()}</p>
            <a
              href={`https://maps.maptiler.com/?center=${location.longitude},${location.latitude}&zoom=15&key=oWRxiawD1WfiefP1Gf0F`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline text-sm mt-3 inline-block"
            >
              View on MapTiler
            </a>
          </div>
        </div>
      )}
    </Card>
  )
}

"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function HelpSupport() {
  const resources = [
    {
      title: "Alzheimer's Association",
      description: "National organization providing support and resources",
      link: "https://www.alz.org",
      phone: "1-800-272-3900",
    },
    {
      title: "Caregiver Support Groups",
      description: "Connect with other caregivers for emotional support",
      link: "https://www.caregiver.org",
      phone: "1-855-227-3640",
    },
    {
      title: "Memory Care Resources",
      description: "Information about memory care facilities and services",
      link: "https://www.memorycare.com",
      phone: "1-888-888-8888",
    },
    {
      title: "Emergency Services",
      description: "Immediate assistance for emergencies",
      link: "tel:911",
      phone: "911",
    },
  ]

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-card">
        <h2 className="text-2xl font-bold text-foreground mb-6">Help & Support Resources</h2>
        <p className="text-muted-foreground mb-8">
          Access important resources and support services for Alzheimer's care and caregiver support.
        </p>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {resources.map((resource, index) => (
          <Card key={index} className="p-6 bg-card hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-foreground mb-2">{resource.title}</h3>
            <p className="text-muted-foreground mb-4">{resource.description}</p>
            <div className="space-y-3">
              <a href={resource.link} target="_blank" rel="noopener noreferrer" className="block">
                <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">Visit Website</Button>
              </a>
              <p className="text-sm text-muted-foreground text-center">
                Phone: <span className="font-semibold text-foreground">{resource.phone}</span>
              </p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-6 bg-accent/10 border border-accent">
        <h3 className="text-lg font-bold text-foreground mb-3">Emergency Contacts</h3>
        <div className="space-y-2 text-sm">
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">Emergency:</span> 911
          </p>
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">Poison Control:</span> 1-800-222-1222
          </p>
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">Crisis Hotline:</span> 988
          </p>
        </div>
      </Card>
    </div>
  )
}

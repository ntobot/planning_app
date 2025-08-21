"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save, Building, User, Clock, Calendar } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

interface InterventionRequest {
  id: string
  subject: string
  building: {
    name: string
    address: string
  }
  client: {
    name: string
    email: string
  }
}

interface Technician {
  id: string
  name: string
  email: string
}

export default function NewTaskPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [interventionRequests, setInterventionRequests] = useState<InterventionRequest[]>([])
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [formData, setFormData] = useState({
    interventionRequestId: "",
    subject: "",
    description: "",
    estimatedDuration: 60,
    technicianId: "",
    scheduledAt: ""
  })

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "PLANNER") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchInterventionRequests()
      fetchTechnicians()
    }
  }, [session])

  const fetchInterventionRequests = async () => {
    try {
      const response = await fetch("/api/intervention-requests?status=PENDING")
      if (response.ok) {
        const data = await response.json()
        setInterventionRequests(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des demandes:", error)
    }
  }

  const fetchTechnicians = async () => {
    try {
      const response = await fetch("/api/users?role=TECHNICIAN")
      if (response.ok) {
        const data = await response.json()
        setTechnicians(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des techniciens:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast.success("Tâche créée avec succès")
        router.push("/planner/tasks")
      } else {
        const error = await response.json()
        toast.error(error.error || "Erreur lors de la création de la tâche")
      }
    } catch (error) {
      console.error("Erreur lors de la création de la tâche:", error)
      toast.error("Erreur lors de la création de la tâche")
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!session || session.user.role !== "PLANNER") {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/planner/tasks" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux tâches
          </Link>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Créer une nouvelle tâche</h1>
            <p className="text-gray-600 mt-2">Transformez une demande d'intervention en tâche planifiée</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Informations de la tâche</CardTitle>
              <CardDescription>
                Remplissez les informations nécessaires pour créer une nouvelle intervention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Demande d'intervention *
                  </label>
                  <Select 
                    value={formData.interventionRequestId} 
                    onValueChange={(value) => handleInputChange("interventionRequestId", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez une demande d'intervention" />
                    </SelectTrigger>
                    <SelectContent>
                      {interventionRequests.map((request) => (
                        <SelectItem key={request.id} value={request.id}>
                          <div className="flex flex-col">
                            <span className="font-medium">{request.subject}</span>
                            <span className="text-xs text-gray-500">
                              {request.building.name} - {request.client?.name || 'Client inconnu'}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sujet *
                  </label>
                  <Input
                    value={formData.subject}
                    onChange={(e) => handleInputChange("subject", e.target.value)}
                    placeholder="Sujet de l'intervention"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    placeholder="Description détaillée de l'intervention"
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Durée estimée (minutes) *
                    </label>
                    <Input
                      type="number"
                      value={formData.estimatedDuration}
                      onChange={(e) => handleInputChange("estimatedDuration", parseInt(e.target.value))}
                      placeholder="60"
                      min="1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Technicien assigné
                    </label>
                    <Select 
                      value={formData.technicianId} 
                      onValueChange={(value) => handleInputChange("technicianId", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez un technicien" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Non assigné</SelectItem>
                        {technicians.map((technician) => (
                          <SelectItem key={technician.id} value={technician.id}>
                            {technician.name} ({technician.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date et heure planifiées
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) => handleInputChange("scheduledAt", e.target.value)}
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="submit" disabled={isLoading} className="flex-1">
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? "Création en cours..." : "Créer la tâche"}
                  </Button>
                  <Link href="/planner/tasks">
                    <Button type="button" variant="outline">
                      Annuler
                    </Button>
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
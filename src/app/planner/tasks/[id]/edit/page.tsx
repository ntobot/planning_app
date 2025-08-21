"use client"

import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save, Building, User, Clock, Calendar } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { toast } from "sonner"

interface Task {
  id: string
  subject: string
  description?: string
  status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
  estimatedDuration: number
  scheduledAt?: string
  completedAt?: string
  interventionRequest: {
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
  technician?: {
    id: string
    name: string
    email: string
  }
}

interface Technician {
  id: string
  name: string
  email: string
}

export default function EditTaskPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [task, setTask] = useState<Task | null>(null)
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    estimatedDuration: 60,
    technicianId: "",
    scheduledAt: "",
    status: "TODO" as "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
  })

  useEffect(() => {
    if (status === "loading") return
    if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN")) {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (params.id && session?.user?.id) {
      fetchTask()
      fetchTechnicians()
    }
  }, [params.id, session])

  const fetchTask = async () => {
    try {
      const response = await fetch(`/api/tasks/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setTask(data)
        setFormData({
          subject: data.subject,
          description: data.description || "",
          estimatedDuration: data.estimatedDuration,
          technicianId: data.technician?.id || "",
          scheduledAt: data.scheduledAt ? format(new Date(data.scheduledAt), "yyyy-MM-dd'T'HH:mm") : "",
          status: data.status
        })
      } else {
        toast.error("Tâche non trouvée")
        router.push("/planner/tasks")
      }
    } catch (error) {
      console.error("Erreur lors de la récupération de la tâche:", error)
      toast.error("Erreur lors de la récupération de la tâche")
    } finally {
      setIsLoading(false)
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
    setIsSaving(true)

    try {
      const response = await fetch(`/api/tasks/${params.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast.success("Tâche mise à jour avec succès")
        router.push(`/planner/tasks/${params.id}`)
      } else {
        const error = await response.json()
        toast.error(error.error || "Erreur lors de la mise à jour de la tâche")
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la tâche:", error)
      toast.error("Erreur lors de la mise à jour de la tâche")
    } finally {
      setIsSaving(false)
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

  if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN")) {
    return null
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Tâche non trouvée</h1>
            <Link href="/planner/tasks">
              <Button>Retour aux tâches</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href={`/planner/tasks/${params.id}`} className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux détails
          </Link>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Modifier la tâche</h1>
            <p className="text-gray-600 mt-2">Mettez à jour les informations de l'intervention</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Informations de la tâche</CardTitle>
              <CardDescription>
                Modifiez les informations de la tâche et de la planification
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Demande d'origine</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      {task.interventionRequest.building.name}
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {task.interventionRequest.client?.name || 'Client inconnu'}
                    </div>
                    <div>
                      <span className="font-medium">Sujet:</span> {task.interventionRequest.subject}
                    </div>
                  </div>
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
                      Statut *
                    </label>
                    <Select 
                      value={formData.status} 
                      onValueChange={(value) => handleInputChange("status", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TODO">À faire</SelectItem>
                        <SelectItem value="IN_PROGRESS">En cours</SelectItem>
                        <SelectItem value="COMPLETED">Terminée</SelectItem>
                        <SelectItem value="CANCELLED">Annulée</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="submit" disabled={isSaving} className="flex-1">
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? "Mise à jour en cours..." : "Enregistrer les modifications"}
                  </Button>
                  <Link href={`/planner/tasks/${params.id}`}>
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
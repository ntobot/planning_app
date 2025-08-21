"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, FileText, Clock, CheckCircle, AlertCircle, Calendar, User, Building, Plus } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"

interface InterventionRequest {
  id: string
  subject: string
  description: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  status: string
  createdAt: string
  building: {
    name: string
    address: string
  }
  client: {
    name: string
    email: string
  }
  task?: {
    id: string
    status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
    scheduledAt?: string
    estimatedDuration: number
  }
}

export default function PlannerRequestsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [requests, setRequests] = useState<InterventionRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "PLANNER") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchRequests()
    }
  }, [session])

  const fetchRequests = async () => {
    try {
      const response = await fetch("/api/intervention-requests")
      if (response.ok) {
        const data = await response.json()
        setRequests(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des demandes:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "LOW": return "bg-blue-100 text-blue-800"
      case "MEDIUM": return "bg-yellow-100 text-yellow-800"
      case "HIGH": return "bg-orange-100 text-orange-800"
      case "URGENT": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING": return "bg-gray-100 text-gray-800"
      case "PROCESSING": return "bg-blue-100 text-blue-800"
      case "SCHEDULED": return "bg-green-100 text-green-800"
      case "COMPLETED": return "bg-green-100 text-green-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case "TODO": return "bg-gray-100 text-gray-800"
      case "IN_PROGRESS": return "bg-blue-100 text-blue-800"
      case "COMPLETED": return "bg-green-100 text-green-800"
      case "CANCELLED": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const handleCreateTask = async (requestId: string) => {
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          interventionRequestId: requestId,
          subject: "Nouvelle intervention",
          description: "À définir",
          estimatedDuration: 60,
        }),
      })

      if (response.ok) {
        await fetchRequests()
      }
    } catch (error) {
      console.error("Erreur lors de la création de la tâche:", error)
    }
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

  const pendingRequests = requests.filter(r => r.status === "PENDING")
  const processingRequests = requests.filter(r => r.status === "PROCESSING")
  const scheduledRequests = requests.filter(r => r.status === "SCHEDULED")

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/planner" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au tableau de bord
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Demandes d'intervention</h1>
          <p className="text-gray-600 mt-2">Traitez les demandes des clients et transformez-les en tâches planifiées</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-gray-600" />
                En attente
              </CardTitle>
              <CardDescription>Demandes à traiter</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingRequests.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600" />
                En traitement
              </CardTitle>
              <CardDescription>Demandes en cours de traitement</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{processingRequests.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Planifiées
              </CardTitle>
              <CardDescription>Demandes avec intervention planifiée</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{scheduledRequests.length}</div>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune demande</h3>
                  <p className="text-gray-600">Il n'y a aucune demande d'intervention pour le moment</p>
                </CardContent>
              </Card>
            ) : (
              requests.map((request) => (
                <Card key={request.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{request.subject}</CardTitle>
                        <CardDescription className="mt-1">
                          <div className="flex items-center gap-2">
                            <Building className="h-4 w-4" />
                            {request.building.name} - {request.building.address}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <User className="h-4 w-4" />
                            {request.client ? (
                              <span>{request.client.name} ({request.client.email})</span>
                            ) : (
                              <span className="text-gray-500">Aucun client assigné</span>
                            )}
                          </div>
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={getPriorityColor(request.priority)}>
                          {request.priority === "LOW" && "Basse"}
                          {request.priority === "MEDIUM" && "Moyenne"}
                          {request.priority === "HIGH" && "Haute"}
                          {request.priority === "URGENT" && "Urgente"}
                        </Badge>
                        <Badge className={getStatusColor(request.status)}>
                          {request.status === "PENDING" && "En attente"}
                          {request.status === "PROCESSING" && "En traitement"}
                          {request.status === "SCHEDULED" && "Planifiée"}
                          {request.status === "COMPLETED" && "Terminée"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <p className="text-gray-700">{request.description}</p>
                      
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-4 w-4 mr-2" />
                        Créée le {format(new Date(request.createdAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                      </div>

                      {request.task ? (
                        <div className="border-t pt-4">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="font-medium">Tâche associée</span>
                            <Badge className={getTaskStatusColor(request.task.status)}>
                              {request.task.status === "TODO" && "À faire"}
                              {request.task.status === "IN_PROGRESS" && "En cours"}
                              {request.task.status === "COMPLETED" && "Terminée"}
                              {request.task.status === "CANCELLED" && "Annulée"}
                            </Badge>
                          </div>
                          
                          {request.task.scheduledAt && (
                            <div className="flex items-center text-sm text-gray-600">
                              <Calendar className="h-4 w-4 mr-2" />
                              Planifiée le {format(new Date(request.task.scheduledAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                              <span className="ml-2">({request.task.estimatedDuration} minutes)</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="border-t pt-4">
                          <div className="flex items-center gap-2">
                            <Button
                              onClick={() => handleCreateTask(request.id)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Créer une tâche
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  )
}
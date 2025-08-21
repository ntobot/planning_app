"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Wrench, Clock, CheckCircle, Calendar, User, MessageCircle } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"

interface Task {
  id: string
  subject: string
  description?: string
  status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
  estimatedDuration: number
  scheduledAt?: string
  completedAt?: string
  interventionRequest: {
    subject: string
    building: {
      name: string
      address: string
    }
  }
  assignments: {
    technician: {
      name: string
      email: string
    }
  }[]
  comments: {
    id: string
    content: string
    createdAt: string
    author: {
      name: string
      role: string
    }
  }[]
}

export default function ClientInterventionsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "CLIENT") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchTasks()
    }
  }, [session])

  const fetchTasks = async () => {
    try {
      const response = await fetch(`/api/tasks?clientId=${session.user.id}`)
      if (response.ok) {
        const data = await response.json()
        setTasks(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des interventions:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "TODO": return "bg-gray-100 text-gray-800"
      case "IN_PROGRESS": return "bg-blue-100 text-blue-800"
      case "COMPLETED": return "bg-green-100 text-green-800"
      case "CANCELLED": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "TODO": return "À faire"
      case "IN_PROGRESS": return "En cours"
      case "COMPLETED": return "Terminée"
      case "CANCELLED": return "Annulée"
      default: return status
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!session || session.user.role !== "CLIENT") {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/client" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au tableau de bord
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Mes interventions</h1>
          <p className="text-gray-600 mt-2">Suivez les interventions planifiées et en cours pour vos demandes</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {tasks.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Wrench className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune intervention</h3>
                  <p className="text-gray-600 mb-4">Vous n'avez pas encore d'intervention planifiée</p>
                  <Link href="/client/new-request">
                    <Button>
                      <Wrench className="h-4 w-4 mr-2" />
                      Créer une demande
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              tasks.map((task) => (
                <Card key={task.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{task.subject}</CardTitle>
                        <CardDescription className="mt-1">
                          {task.interventionRequest.building.name} - {task.interventionRequest.building.address}
                        </CardDescription>
                      </div>
                      <Badge className={getStatusColor(task.status)}>
                        {getStatusText(task.status)}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {task.description && (
                        <p className="text-gray-700">{task.description}</p>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {task.scheduledAt && (
                          <div className="flex items-center text-sm text-gray-600">
                            <Calendar className="h-4 w-4 mr-2" />
                            Planifiée le {format(new Date(task.scheduledAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                          </div>
                        )}
                        
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="h-4 w-4 mr-2" />
                            Durée estimée: {task.estimatedDuration} minutes
                        </div>
                      </div>

                      {task.assignments.length > 0 && (
                        <div className="border-t pt-4">
                          <div className="flex items-center gap-2 mb-2">
                            <User className="h-4 w-4 text-blue-600" />
                            <span className="font-medium">Technicien(s) assigné(s)</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {task.assignments.map((assignment, index) => (
                              <Badge key={index} variant="outline">
                                {assignment.technician.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {task.comments.length > 0 && (
                        <div className="border-t pt-4">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageCircle className="h-4 w-4 text-green-600" />
                            <span className="font-medium">Commentaires ({task.comments.length})</span>
                          </div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {task.comments.slice(0, 3).map((comment) => (
                              <div key={comment.id} className="text-sm p-2 bg-gray-50 rounded">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium">{comment.author.name}</span>
                                  <span className="text-xs text-gray-500">
                                    {format(new Date(comment.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                                  </span>
                                </div>
                                <p className="text-gray-700">{comment.content}</p>
                              </div>
                            ))}
                            {task.comments.length > 3 && (
                              <p className="text-sm text-gray-500 text-center">
                                +{task.comments.length - 3} commentaire(s) supplémentaire(s)
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {task.completedAt && (
                        <div className="flex items-center text-sm text-green-600">
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Terminée le {format(new Date(task.completedAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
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
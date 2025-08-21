"use client"

import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Edit, Trash2, Building, User, Clock, Calendar, MessageSquare, CheckCircle, AlertCircle } from "lucide-react"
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
  createdAt: string
  interventionRequest: {
    id: string
    subject: string
    description: string
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
    status: string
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
  comments: {
    id: string
    content: string
    createdAt: string
    author: {
      id: string
      name: string
      role: string
    }
  }[]
}

export default function TaskDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const [task, setTask] = useState<Task | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (status === "loading") return
    if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN" && session.user.role !== "TECHNICIAN")) {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (params.id && session?.user?.id) {
      fetchTask()
    }
  }, [params.id, session])

  const fetchTask = async () => {
    try {
      const response = await fetch(`/api/tasks/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setTask(data)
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

  const handleDelete = async () => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette tâche ?")) {
      return
    }

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/tasks/${params.id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Tâche supprimée avec succès")
        router.push("/planner/tasks")
      } else {
        const error = await response.json()
        toast.error(error.error || "Erreur lors de la suppression de la tâche")
      }
    } catch (error) {
      console.error("Erreur lors de la suppression de la tâche:", error)
      toast.error("Erreur lors de la suppression de la tâche")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    try {
      const response = await fetch(`/api/tasks/${params.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (response.ok) {
        toast.success("Statut mis à jour avec succès")
        fetchTask()
      } else {
        const error = await response.json()
        toast.error(error.error || "Erreur lors de la mise à jour du statut")
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour du statut:", error)
      toast.error("Erreur lors de la mise à jour du statut")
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "LOW": return "bg-blue-100 text-blue-800"
      case "MEDIUM": return "bg-yellow-100 text-yellow-800"
      case "HIGH": return "bg-orange-100 text-orange-800"
      case "URGENT": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case "LOW": return "Basse"
      case "MEDIUM": return "Moyenne"
      case "HIGH": return "Haute"
      case "URGENT": return "Urgente"
      default: return priority
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN" && session.user.role !== "TECHNICIAN")) {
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
          <Link href="/planner/tasks" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux tâches
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl">{task.subject}</CardTitle>
                    <CardDescription className="mt-2">
                      Créée le {format(new Date(task.createdAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(task.status)}>
                    {getStatusText(task.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {task.description && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Description</h3>
                      <p className="text-gray-700">{task.description}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Demande d'origine</h3>
                      <div className="space-y-2">
                        <div className="flex items-center text-sm text-gray-600">
                          <Building className="h-4 w-4 mr-2" />
                          {task.interventionRequest.building.name}
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <User className="h-4 w-4 mr-2" />
                          {task.interventionRequest.client?.name || 'Client inconnu'}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getPriorityColor(task.interventionRequest.priority)}>
                            {getPriorityText(task.interventionRequest.priority)}
                          </Badge>
                          <Badge className={getStatusColor(task.interventionRequest.status)}>
                            {getStatusText(task.interventionRequest.status)}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Planification</h3>
                      <div className="space-y-2">
                        {task.scheduledAt && (
                          <div className="flex items-center text-sm text-gray-600">
                            <Calendar className="h-4 w-4 mr-2" />
                            {format(new Date(task.scheduledAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                          </div>
                        )}
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="h-4 w-4 mr-2" />
                          {task.estimatedDuration} minutes
                        </div>
                        {task.completedAt && (
                          <div className="flex items-center text-sm text-green-600">
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Terminée le {format(new Date(task.completedAt), "dd/MM/yyyy", { locale: fr })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {task.technician && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Technicien assigné</h3>
                      <div className="flex items-center text-sm text-gray-600">
                        <User className="h-4 w-4 mr-2" />
                        {task.technician.name} ({task.technician.email})
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Commentaires ({task.comments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {task.comments.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Aucun commentaire pour cette tâche</p>
                ) : (
                  <div className="space-y-4">
                    {task.comments.map((comment) => (
                      <div key={comment.id} className="border-l-2 border-gray-200 pl-4">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{comment.author.name}</span>
                          <span className="text-xs text-gray-500">
                            {format(new Date(comment.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700">{comment.content}</p>
                        <Badge variant="outline" className="text-xs mt-1">
                          {comment.author.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(session.user.role === "PLANNER" || session.user.role === "ADMIN") && (
                  <>
                    <Link href={`/planner/tasks/${task.id}/edit`}>
                      <Button className="w-full" variant="outline">
                        <Edit className="h-4 w-4 mr-2" />
                        Modifier
                      </Button>
                    </Link>
                    <Button 
                      className="w-full" 
                      variant="outline" 
                      onClick={handleDelete}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {isDeleting ? "Suppression..." : "Supprimer"}
                    </Button>
                  </>
                )}

                {session.user.role === "TECHNICIAN" && task.status !== "COMPLETED" && (
                  <Button 
                    className="w-full" 
                    onClick={() => handleStatusChange("COMPLETED")}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Marquer comme terminée
                  </Button>
                )}

                {session.user.role === "TECHNICIAN" && task.status === "TODO" && (
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => handleStatusChange("IN_PROGRESS")}
                  >
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Commencer l'intervention
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Informations de la demande</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="font-medium text-sm text-gray-900">Sujet de la demande</h4>
                  <p className="text-sm text-gray-600">{task.interventionRequest.subject}</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-900">Description</h4>
                  <p className="text-sm text-gray-600">{task.interventionRequest.description}</p>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-900">Priorité</h4>
                  <Badge className={getPriorityColor(task.interventionRequest.priority)}>
                    {getPriorityText(task.interventionRequest.priority)}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
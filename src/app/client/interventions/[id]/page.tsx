"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Wrench, Clock, CheckCircle, Calendar, User, Building, MessageCircle, Send } from "lucide-react"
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

export default function ClientInterventionDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [task, setTask] = useState<Task | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [newComment, setNewComment] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "CLIENT") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    const taskId = router.query.id as string
    if (taskId && session?.user?.id) {
      fetchTask(taskId)
    }
  }, [router.query.id, session])

  const fetchTask = async (taskId: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}?clientId=${session.user.id}`)
      if (response.ok) {
        const data = await response.json()
        setTask(data)
      } else {
        router.push("/client/interventions")
      }
    } catch (error) {
      console.error("Erreur lors de la récupération de l'intervention:", error)
      router.push("/client/interventions")
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddComment = async () => {
    if (!task || !newComment.trim()) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/tasks/${task.id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          content: newComment,
          authorId: session.user.id
        }),
      })

      if (response.ok) {
        setNewComment("")
        await fetchTask(task.id)
        toast.success("Commentaire ajouté avec succès")
      }
    } catch (error) {
      console.error("Erreur lors de l'ajout du commentaire:", error)
      toast.error("Erreur lors de l'ajout du commentaire")
    } finally {
      setIsSubmitting(false)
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
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Intervention non trouvée</h1>
            <Link href="/client/interventions">
              <Button>Retour à mes interventions</Button>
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
          <Link href="/client/interventions" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour à mes interventions
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl">{task.subject}</CardTitle>
                    <CardDescription className="mt-2">
                      <div className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        {task.interventionRequest.building.name} - {task.interventionRequest.building.address}
                      </div>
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
                    <div>
                      <h4 className="font-medium mb-2">Description</h4>
                      <p className="text-gray-700">{task.description}</p>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  </div>

                  {task.assignments.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Technicien(s) assigné(s)</h4>
                      <div className="flex flex-wrap gap-2">
                        {task.assignments.map((assignment, index) => (
                          <Badge key={index} variant="outline">
                            {assignment.technician.name}
                          </Badge>
                        ))}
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

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-green-600" />
                  Commentaires ({task.comments.length})
                </CardTitle>
                <CardDescription>
                  Échangez avec les techniciens et planificateurs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {task.comments.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>Aucun commentaire pour le moment</p>
                      </div>
                    ) : (
                      task.comments.map((comment) => (
                        <div key={comment.id} className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{comment.author.name}</span>
                              <Badge variant="outline" className="text-xs">
                                {comment.author.role === "CLIENT" && "Client"}
                                {comment.author.role === "TECHNICIAN" && "Technicien"}
                                {comment.author.role === "PLANNER" && "Planificateur"}
                                {comment.author.role === "ADMIN" && "Admin"}
                              </Badge>
                            </div>
                            <span className="text-xs text-gray-500">
                              {format(new Date(comment.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                            </span>
                          </div>
                          <p className="text-gray-700">{comment.content}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="border-t pt-4">
                    <div className="space-y-2">
                      <label htmlFor="comment" className="text-sm font-medium">
                        Ajouter un commentaire
                      </label>
                      <div className="flex gap-2">
                        <Textarea
                          id="comment"
                          placeholder="Écrivez votre commentaire ici..."
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          rows={3}
                          className="flex-1"
                        />
                        <Button 
                          onClick={handleAddComment}
                          disabled={!newComment.trim() || isSubmitting}
                          className="self-end"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Envoyer
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Informations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <span className="font-medium text-sm">Statut</span>
                  <div className="mt-1">
                    <Badge className={getStatusColor(task.status)}>
                      {getStatusText(task.status)}
                    </Badge>
                  </div>
                </div>

                <div>
                  <span className="font-medium text-sm">Demande originale</span>
                  <p className="text-sm text-gray-600 mt-1">{task.interventionRequest.subject}</p>
                </div>

                <div>
                  <span className="font-medium text-sm">Bâtiment</span>
                  <p className="text-sm text-gray-600 mt-1">{task.interventionRequest.building.name}</p>
                  <p className="text-xs text-gray-500">{task.interventionRequest.building.address}</p>
                </div>

                {task.assignments.length > 0 && (
                  <div>
                    <span className="font-medium text-sm">Technicien(s)</span>
                    <div className="mt-1 space-y-1">
                      {task.assignments.map((assignment, index) => (
                        <p key={index} className="text-sm text-gray-600">
                          {assignment.technician.name}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {task.scheduledAt && (
                  <div>
                    <span className="font-medium text-sm">Date planifiée</span>
                    <p className="text-sm text-gray-600 mt-1">
                      {format(new Date(task.scheduledAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                    </p>
                  </div>
                )}

                <div>
                  <span className="font-medium text-sm">Durée estimée</span>
                  <p className="text-sm text-gray-600 mt-1">{task.estimatedDuration} minutes</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Actions rapides</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/client/interventions">
                  <Button variant="outline" className="w-full">
                    Retour à la liste
                  </Button>
                </Link>
                
                <Link href="/client/new-request">
                  <Button variant="outline" className="w-full">
                    Nouvelle demande
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
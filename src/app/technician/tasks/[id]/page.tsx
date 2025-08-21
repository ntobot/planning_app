"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Wrench, Clock, CheckCircle, Calendar, User, Building, MessageCircle, Send, Play } from "lucide-react"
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

interface Comment {
  content: string
}

export default function TechnicianTaskDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [task, setTask] = useState<Task | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [newComment, setNewComment] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "TECHNICIAN") {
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
      const response = await fetch(`/api/tasks/${taskId}?technicianId=${session.user.id}`)
      if (response.ok) {
        const data = await response.json()
        setTask(data)
      } else {
        router.push("/technician/tasks")
      }
    } catch (error) {
      console.error("Erreur lors de la récupération de la tâche:", error)
      router.push("/technician/tasks")
    } finally {
      setIsLoading(false)
    }
  }

  const handleStartTask = async () => {
    if (!task) return

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      })

      if (response.ok) {
        await fetchTask(task.id)
        toast.success("Intervention démarrée avec succès")
      }
    } catch (error) {
      console.error("Erreur lors du démarrage de la tâche:", error)
      toast.error("Erreur lors du démarrage de l'intervention")
    }
  }

  const handleCompleteTask = async () => {
    if (!task) return

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          status: "COMPLETED",
          completedAt: new Date().toISOString()
        }),
      })

      if (response.ok) {
        await fetchTask(task.id)
        toast.success("Intervention terminée avec succès")
      }
    } catch (error) {
      console.error("Erreur lors de la complétion de la tâche:", error)
      toast.error("Erreur lors de la terminaison de l'intervention")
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

  if (!session || session.user.role !== "TECHNICIAN") {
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
            <Link href="/technician/tasks">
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
          <Link href="/technician/tasks" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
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
                      <div className="flex items-center gap-2 mt-1">
                        <User className="h-4 w-4" />
                        {task.interventionRequest.client ? (
                          <span>{task.interventionRequest.client.name} ({task.interventionRequest.client.email})</span>
                        ) : (
                          <span className="text-gray-500">Aucun client assigné</span>
                        )}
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

                  {task.completedAt && (
                    <div className="flex items-center text-sm text-green-600">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Terminée le {format(new Date(task.completedAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                    </div>
                  )}

                  <div className="flex gap-2 pt-4">
                    {task.status === "TODO" && (
                      <Button 
                        onClick={handleStartTask}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Commencer l'intervention
                      </Button>
                    )}
                    
                    {task.status === "IN_PROGRESS" && (
                      <Button 
                        onClick={handleCompleteTask}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Terminer l'intervention
                      </Button>
                    )}
                  </div>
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
                  Échangez avec le client et le planificateur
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
                  <span className="font-medium text-sm">Client</span>
                  <p className="text-sm text-gray-600 mt-1">{task.interventionRequest.client?.name || 'Client inconnu'}</p>
                  {task.interventionRequest.client && (
                    <p className="text-xs text-gray-500">{task.interventionRequest.client.email}</p>
                  )}
                </div>

                <div>
                  <span className="font-medium text-sm">Bâtiment</span>
                  <p className="text-sm text-gray-600 mt-1">{task.interventionRequest.building.name}</p>
                  <p className="text-xs text-gray-500">{task.interventionRequest.building.address}</p>
                </div>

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
                <Link href="/technician/tasks">
                  <Button variant="outline" className="w-full">
                    Retour à la liste
                  </Button>
                </Link>
                
                {task.status === "TODO" && (
                  <Button 
                    onClick={handleStartTask}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Commencer
                  </Button>
                )}
                
                {task.status === "IN_PROGRESS" && (
                  <Button 
                    onClick={handleCompleteTask}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Terminer
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
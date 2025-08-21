"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Wrench, Clock, CheckCircle, Calendar, User, Building, MessageCircle, Play } from "lucide-react"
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

export default function TechnicianTasksPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("ALL")

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "TECHNICIAN") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchTasks()
    }
  }, [session])

  useEffect(() => {
    filterTasks()
  }, [tasks, statusFilter])

  const fetchTasks = async () => {
    try {
      const response = await fetch(`/api/tasks?technicianId=${session.user.id}`)
      if (response.ok) {
        const data = await response.json()
        setTasks(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des tâches:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterTasks = () => {
    let filtered = tasks

    if (statusFilter !== "ALL") {
      filtered = filtered.filter(task => task.status === statusFilter)
    }

    setFilteredTasks(filtered)
  }

  const handleStartTask = async (taskId: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      })

      if (response.ok) {
        await fetchTasks()
      }
    } catch (error) {
      console.error("Erreur lors du démarrage de la tâche:", error)
    }
  }

  const handleCompleteTask = async (taskId: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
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
        await fetchTasks()
      }
    } catch (error) {
      console.error("Erreur lors de la complétion de la tâche:", error)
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

  const todoTasks = tasks.filter(t => t.status === "TODO")
  const inProgressTasks = tasks.filter(t => t.status === "IN_PROGRESS")
  const completedTasks = tasks.filter(t => t.status === "COMPLETED")
  const todayTasks = tasks.filter(t => {
    if (!t.scheduledAt) return false
    const today = new Date()
    const taskDate = new Date(t.scheduledAt)
    return taskDate.toDateString() === today.toDateString()
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/technician" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au tableau de bord
          </Link>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mes interventions</h1>
            <p className="text-gray-600 mt-2">Consultez et gérez vos interventions assignées</p>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrer par statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Toutes les tâches</SelectItem>
              <SelectItem value="TODO">À faire</SelectItem>
              <SelectItem value="IN_PROGRESS">En cours</SelectItem>
              <SelectItem value="COMPLETED">Terminées</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">À faire</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todoTasks.length}</div>
              <p className="text-xs text-muted-foreground">Tâches à faire</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En cours</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inProgressTasks.length}</div>
              <p className="text-xs text-muted-foreground">En intervention</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Terminées</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completedTasks.length}</div>
              <p className="text-xs text-muted-foreground">Interventions terminées</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Aujourd'hui</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todayTasks.length}</div>
              <p className="text-xs text-muted-foreground">Prévues aujourd'hui</p>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTasks.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Wrench className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune intervention</h3>
                  <p className="text-gray-600">Vous n'avez aucune intervention assignée pour le moment</p>
                </CardContent>
              </Card>
            ) : (
              filteredTasks.map((task) => (
                <Card key={task.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{task.subject}</CardTitle>
                        <CardDescription className="mt-1">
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
                        <p className="text-gray-700">{task.description}</p>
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

                      {task.comments.length > 0 && (
                        <div className="border-t pt-4">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageCircle className="h-4 w-4 text-green-600" />
                            <span className="font-medium">Commentaires ({task.comments.length})</span>
                          </div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {task.comments.slice(0, 2).map((comment) => (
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
                            {task.comments.length > 2 && (
                              <p className="text-sm text-gray-500 text-center">
                                +{task.comments.length - 2} commentaire(s) supplémentaire(s)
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

                      <div className="flex gap-2 pt-2">
                        <Link href={`/technician/tasks/${task.id}`}>
                          <Button variant="outline" size="sm">
                            Voir les détails
                          </Button>
                        </Link>
                        
                        {task.status === "TODO" && (
                          <Button 
                            onClick={() => handleStartTask(task.id)}
                            className="bg-blue-600 hover:bg-blue-700"
                            size="sm"
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Commencer
                          </Button>
                        )}
                        
                        {task.status === "IN_PROGRESS" && (
                          <Button 
                            onClick={() => handleCompleteTask(task.id)}
                            className="bg-green-600 hover:bg-green-700"
                            size="sm"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Terminer
                          </Button>
                        )}
                      </div>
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
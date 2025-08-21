"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Wrench, Plus, Search, Filter, Calendar, User, Building, Clock } from "lucide-react"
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
  assignments: {
    technician: {
      name: string
      email: string
    }
  }[]
}

export default function PlannerTasksPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [sortBy, setSortBy] = useState<string>("createdAt")

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "PLANNER") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchTasks()
    }
  }, [session])

  useEffect(() => {
    filterAndSortTasks()
  }, [tasks, searchTerm, statusFilter, sortBy])

  const fetchTasks = async () => {
    try {
      const response = await fetch("/api/tasks")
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

  const filterAndSortTasks = () => {
    let filtered = tasks

    if (searchTerm) {
      filtered = filtered.filter(task =>
        task.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.interventionRequest.building.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.interventionRequest.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
      )
    }

    if (statusFilter !== "ALL") {
      filtered = filtered.filter(task => task.status === statusFilter)
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "scheduledAt":
          if (!a.scheduledAt && !b.scheduledAt) return 0
          if (!a.scheduledAt) return 1
          if (!b.scheduledAt) return -1
          return new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
        case "status":
          return a.status.localeCompare(b.status)
        case "createdAt":
        default:
          return new Date(b.interventionRequest.createdAt).getTime() - new Date(a.interventionRequest.createdAt).getTime()
      }
    })

    setFilteredTasks(filtered)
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

  if (!session || session.user.role !== "PLANNER") {
    return null
  }

  const todoTasks = tasks.filter(t => t.status === "TODO")
  const inProgressTasks = tasks.filter(t => t.status === "IN_PROGRESS")
  const completedTasks = tasks.filter(t => t.status === "COMPLETED")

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

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestion des tâches</h1>
            <p className="text-gray-600 mt-2">Gérez toutes les interventions et tâches planifiées</p>
          </div>
          <Link href="/planner/tasks/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle tâche
            </Button>
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">À faire</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todoTasks.length}</div>
              <p className="text-xs text-muted-foreground">Tâches à planifier</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En cours</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inProgressTasks.length}</div>
              <p className="text-xs text-muted-foreground">Interventions en cours</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Terminées</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completedTasks.length}</div>
              <p className="text-xs text-muted-foreground">Interventions terminées</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Liste des tâches</CardTitle>
            <CardDescription>
              Consultez et gérez toutes les interventions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Rechercher une tâche..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Filtrer par statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tous les statuts</SelectItem>
                  <SelectItem value="TODO">À faire</SelectItem>
                  <SelectItem value="IN_PROGRESS">En cours</SelectItem>
                  <SelectItem value="COMPLETED">Terminées</SelectItem>
                  <SelectItem value="CANCELLED">Annulées</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Date de création</SelectItem>
                  <SelectItem value="scheduledAt">Date planifiée</SelectItem>
                  <SelectItem value="status">Statut</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTasks.length === 0 ? (
                  <div className="text-center py-12">
                    <Wrench className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune tâche trouvée</h3>
                    <p className="text-gray-600 mb-4">Aucune tâche ne correspond à vos critères de recherche</p>
                    <Link href="/planner/tasks/new">
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Créer une tâche
                      </Button>
                    </Link>
                  </div>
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
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                                <Calendar className="h-4 w-4 mr-2" />
                                Terminée le {format(new Date(task.completedAt), "dd/MM/yyyy", { locale: fr })}
                              </div>
                            )}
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

                          <div className="flex gap-2 pt-2">
                            <Link href={`/planner/tasks/${task.id}`}>
                              <Button variant="outline" size="sm">
                                Voir les détails
                              </Button>
                            </Link>
                            <Link href={`/planner/tasks/${task.id}/edit`}>
                              <Button variant="outline" size="sm">
                                Modifier
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
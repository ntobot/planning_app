"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Users, Plus, Search, Mail, Phone, Wrench, Calendar } from "lucide-react"
import Link from "next/link"

interface Technician {
  id: string
  name: string
  email: string
  phone?: string
  speciality?: string
  createdAt: string
  assignments: {
    id: string
    task: {
      id: string
      subject: string
      status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
      scheduledAt?: string
      estimatedDuration: number
    }
  }[]
}

export default function PlannerTechniciansPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [filteredTechnicians, setFilteredTechnicians] = useState<Technician[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "PLANNER") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchTechnicians()
    }
  }, [session])

  useEffect(() => {
    filterTechnicians()
  }, [technicians, searchTerm])

  const fetchTechnicians = async () => {
    try {
      const response = await fetch("/api/users?role=TECHNICIAN")
      if (response.ok) {
        const data = await response.json()
        setTechnicians(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des techniciens:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterTechnicians = () => {
    let filtered = technicians

    if (searchTerm) {
      filtered = filtered.filter(technician =>
        technician.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        technician.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        technician.speciality?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredTechnicians(filtered)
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

  const activeTechnicians = technicians.filter(t => 
    t.assignments.some(a => a.task.status === "IN_PROGRESS")
  )
  const availableTechnicians = technicians.filter(t => 
    !t.assignments.some(a => a.task.status === "IN_PROGRESS")
  )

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
            <h1 className="text-3xl font-bold text-gray-900">Gestion des techniciens</h1>
            <p className="text-gray-600 mt-2">Gérez les techniciens et leurs interventions</p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Ajouter un technicien
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total des techniciens</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{technicians.length}</div>
              <p className="text-xs text-muted-foreground">Techniciens inscrits</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Disponibles</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{availableTechnicians.length}</div>
              <p className="text-xs text-muted-foreground">Prêts pour intervention</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Liste des techniciens</CardTitle>
            <CardDescription>
              Consultez et gérez tous les techniciens
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 mb-6">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Rechercher un technicien..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTechnicians.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun technicien trouvé</h3>
                    <p className="text-gray-600 mb-4">Aucun technicien ne correspond à votre recherche</p>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Ajouter un technicien
                    </Button>
                  </div>
                ) : (
                  filteredTechnicians.map((technician) => {
                    const currentTask = technician.assignments.find(a => a.task.status === "IN_PROGRESS")
                    const upcomingTasks = technician.assignments.filter(a => 
                      a.task.status === "TODO" && a.task.scheduledAt
                    )
                    const completedTasks = technician.assignments.filter(a => a.task.status === "COMPLETED")

                    return (
                      <Card key={technician.id} className="hover:shadow-md transition-shadow">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg">{technician.name}</CardTitle>
                              <CardDescription className="mt-1">
                                <div className="flex items-center gap-2">
                                  <Mail className="h-4 w-4" />
                                  {technician.email}
                                </div>
                                {technician.phone && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <Phone className="h-4 w-4" />
                                    {technician.phone}
                                  </div>
                                )}
                                {technician.speciality && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <Wrench className="h-4 w-4" />
                                    Spécialité: {technician.speciality}
                                  </div>
                                )}
                              </CardDescription>
                            </div>
                            <div className="flex gap-2">
                              {currentTask ? (
                                <Badge className="bg-blue-100 text-blue-800">
                                  En intervention
                                </Badge>
                              ) : (
                                <Badge className="bg-green-100 text-green-800">
                                  Disponible
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="font-medium">Tâches totales:</span>
                                <span className="ml-2">{technician.assignments.length}</span>
                              </div>
                              <div>
                                <span className="font-medium">Terminées:</span>
                                <span className="ml-2">{completedTasks.length}</span>
                              </div>
                              <div>
                                <span className="font-medium">À venir:</span>
                                <span className="ml-2">{upcomingTasks.length}</span>
                              </div>
                            </div>

                            {currentTask && (
                              <div className="border-t pt-4">
                                <div className="flex items-center gap-2 mb-2">
                                  <Wrench className="h-4 w-4 text-blue-600" />
                                  <span className="font-medium">Intervention en cours</span>
                                </div>
                                <div className="bg-blue-50 p-3 rounded">
                                  <p className="font-medium">{currentTask.task.subject}</p>
                                  <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                                    <span>{currentTask.task.estimatedDuration} minutes</span>
                                    {currentTask.task.scheduledAt && (
                                      <span>
                                        {new Date(currentTask.task.scheduledAt).toLocaleDateString('fr-FR')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            {upcomingTasks.length > 0 && (
                              <div className="border-t pt-4">
                                <div className="flex items-center gap-2 mb-2">
                                  <Calendar className="h-4 w-4 text-green-600" />
                                  <span className="font-medium">Prochaines interventions</span>
                                </div>
                                <div className="space-y-2">
                                  {upcomingTasks.slice(0, 3).map((assignment) => (
                                    <div key={assignment.id} className="bg-gray-50 p-2 rounded text-sm">
                                      <p className="font-medium">{assignment.task.subject}</p>
                                      <div className="flex items-center gap-2 text-gray-600">
                                        {assignment.task.scheduledAt && (
                                          <span>
                                            {new Date(assignment.task.scheduledAt).toLocaleDateString('fr-FR')} à {new Date(assignment.task.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                          </span>
                                        )}
                                        <span>({assignment.task.estimatedDuration} min)</span>
                                      </div>
                                    </div>
                                  ))}
                                  {upcomingTasks.length > 3 && (
                                    <p className="text-sm text-gray-500 text-center">
                                      +{upcomingTasks.length - 3} intervention(s) à venir
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="flex gap-2 pt-2">
                              <Link href={`/planner/technicians/${technician.id}`}>
                                <Button variant="outline" size="sm">
                                  Voir les détails
                                </Button>
                              </Link>
                              <Link href={`/planner/technicians/${technician.id}/edit`}>
                                <Button variant="outline" size="sm">
                                  Modifier
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
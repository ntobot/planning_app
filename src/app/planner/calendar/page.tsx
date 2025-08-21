"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar as CalendarIcon, Plus, Filter } from "lucide-react"
import Link from "next/link"
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import listPlugin from '@fullcalendar/list'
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

export default function PlannerCalendarPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "TODO": return "#6B7280"
      case "IN_PROGRESS": return "#3B82F6"
      case "COMPLETED": return "#10B981"
      case "CANCELLED": return "#EF4444"
      default: return "#6B7280"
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

  const calendarEvents = tasks
    .filter(task => task.scheduledAt)
    .map(task => ({
      id: task.id,
      title: task.subject,
      start: task.scheduledAt,
      end: task.scheduledAt ? new Date(new Date(task.scheduledAt).getTime() + task.estimatedDuration * 60000).toISOString() : undefined,
      backgroundColor: getStatusColor(task.status),
      borderColor: getStatusColor(task.status),
      extendedProps: {
        task: task
      }
    }))

  const handleEventClick = (clickInfo: any) => {
    setSelectedTask(clickInfo.event.extendedProps.task)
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
          <Link href="/planner" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au tableau de bord
          </Link>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Calendrier des interventions</h1>
            <p className="text-gray-600 mt-2">Planifiez et visualisez les interventions dans le temps</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filtrer
            </Button>
            <Link href="/planner/tasks">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nouvelle tâche
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-green-600" />
                  Calendrier
                </CardTitle>
                <CardDescription>
                  Vue mensuelle des interventions planifiées
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                  </div>
                ) : (
                  <FullCalendar
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
                    initialView="dayGridMonth"
                    headerToolbar={{
                      left: 'prev,next today',
                      center: 'title',
                      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
                    }}
                    locale="fr"
                    events={calendarEvents}
                    eventClick={handleEventClick}
                    height={600}
                    eventDisplay="block"
                    eventTimeFormat={{
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false
                    }}
                  />
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Légende</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-gray-500"></div>
                  <span className="text-sm">À faire</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-blue-500"></div>
                  <span className="text-sm">En cours</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-green-500"></div>
                  <span className="text-sm">Terminée</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-red-500"></div>
                  <span className="text-sm">Annulée</span>
                </div>
              </CardContent>
            </Card>

            {selectedTask && (
              <Card>
                <CardHeader>
                  <CardTitle>Détails de l'intervention</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-medium">{selectedTask.subject}</h4>
                    {selectedTask.description && (
                      <p className="text-sm text-gray-600 mt-1">{selectedTask.description}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="font-medium">Statut:</span>
                      <Badge className={`ml-2 ${getStatusColor(selectedTask.status)} text-white`}>
                        {getStatusText(selectedTask.status)}
                      </Badge>
                    </div>
                    
                    {selectedTask.scheduledAt && (
                      <div className="text-sm">
                        <span className="font-medium">Planifiée:</span>
                        <span className="ml-2">
                          {format(new Date(selectedTask.scheduledAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
                        </span>
                      </div>
                    )}

                    <div className="text-sm">
                      <span className="font-medium">Durée:</span>
                      <span className="ml-2">{selectedTask.estimatedDuration} minutes</span>
                    </div>

                    <div className="text-sm">
                      <span className="font-medium">Bâtiment:</span>
                      <span className="ml-2">{selectedTask.interventionRequest.building.name}</span>
                    </div>

                    <div className="text-sm">
                      <span className="font-medium">Client:</span>
                      <span className="ml-2">{selectedTask.interventionRequest.client?.name || 'Client inconnu'}</span>
                    </div>

                    {selectedTask.assignments.length > 0 && (
                      <div className="text-sm">
                        <span className="font-medium">Technicien(s):</span>
                        <div className="mt-1">
                          {selectedTask.assignments.map((assignment, index) => (
                            <div key={index} className="text-xs bg-gray-100 rounded px-2 py-1 mb-1">
                              {assignment.technician.name}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Statistiques</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Total des tâches</span>
                  <span className="font-medium">{tasks.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Tâches planifiées</span>
                  <span className="font-medium">{tasks.filter(t => t.scheduledAt).length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">En cours</span>
                  <span className="font-medium">{tasks.filter(t => t.status === "IN_PROGRESS").length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Terminées</span>
                  <span className="font-medium">{tasks.filter(t => t.status === "COMPLETED").length}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
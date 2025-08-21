"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar as CalendarIcon, Wrench, Clock, User, Building } from "lucide-react"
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
}

export default function TechnicianCalendarPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)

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

  if (!session || session.user.role !== "TECHNICIAN") {
    return null
  }

  const todayTasks = tasks.filter(t => {
    if (!t.scheduledAt) return false
    const today = new Date()
    const taskDate = new Date(t.scheduledAt)
    return taskDate.toDateString() === today.toDateString()
  })

  const upcomingTasks = tasks.filter(t => {
    if (!t.scheduledAt) return false
    const today = new Date()
    const taskDate = new Date(t.scheduledAt)
    return taskDate > today && t.status !== "COMPLETED"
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
            <h1 className="text-3xl font-bold text-gray-900">Mon planning</h1>
            <p className="text-gray-600 mt-2">Consultez votre calendrier d'interventions</p>
          </div>
          <Link href="/technician/tasks">
            <Button>
              <Wrench className="h-4 w-4 mr-2" />
              Voir mes interventions
            </Button>
          </Link>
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
                  Vue mensuelle de vos interventions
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
                  </div>

                  <Link href={`/technician/tasks/${selectedTask.id}`}>
                    <Button className="w-full" size="sm">
                      Voir les détails
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Aujourd'hui</CardTitle>
                <CardDescription>{todayTasks.length} intervention(s)</CardDescription>
              </CardHeader>
              <CardContent>
                {todayTasks.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    Aucune intervention aujourd'hui
                  </p>
                ) : (
                  <div className="space-y-2">
                    {todayTasks.slice(0, 3).map((task) => (
                      <div key={task.id} className="p-2 bg-gray-50 rounded text-sm">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{task.subject}</span>
                          <Badge className={`text-xs ${getStatusColor(task.status)}`}>
                            {getStatusText(task.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center text-xs text-gray-600">
                          <Clock className="h-3 w-3 mr-1" />
                          {task.scheduledAt && format(new Date(task.scheduledAt), "HH:mm", { locale: fr })}
                          <span className="ml-2">({task.estimatedDuration} min)</span>
                        </div>
                      </div>
                    ))}
                    {todayTasks.length > 3 && (
                      <p className="text-xs text-gray-500 text-center">
                        +{todayTasks.length - 3} intervention(s) supplémentaire(s)
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Prochaines interventions</CardTitle>
                <CardDescription>{upcomingTasks.length} à venir</CardDescription>
              </CardHeader>
              <CardContent>
                {upcomingTasks.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    Aucune prochaine intervention
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {upcomingTasks.slice(0, 5).map((task) => (
                      <div key={task.id} className="p-2 bg-gray-50 rounded text-sm">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{task.subject}</span>
                          <Badge className={`text-xs ${getStatusColor(task.status)}`}>
                            {getStatusText(task.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center text-xs text-gray-600">
                          <CalendarIcon className="h-3 w-3 mr-1" />
                          {task.scheduledAt && format(new Date(task.scheduledAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                        </div>
                        <div className="flex items-center text-xs text-gray-600 mt-1">
                          <Building className="h-3 w-3 mr-1" />
                          {task.interventionRequest.building.name}
                        </div>
                      </div>
                    ))}
                    {upcomingTasks.length > 5 && (
                      <p className="text-xs text-gray-500 text-center">
                        +{upcomingTasks.length - 5} intervention(s) à venir
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
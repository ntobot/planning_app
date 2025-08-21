"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, KanbanIcon, Plus, User, Clock, Calendar, Building } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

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

interface SortableTaskCardProps {
  task: Task
}

function SortableTaskCard({ task }: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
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

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="mb-3 cursor-move"
    >
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <CardTitle className="text-sm font-medium line-clamp-2">
              {task.subject}
            </CardTitle>
            <Badge className={getStatusColor(task.status)}>
              {getStatusText(task.status)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-2">
            <div className="flex items-center text-xs text-gray-600">
              <Building className="h-3 w-3 mr-1" />
              <span className="truncate">{task.interventionRequest.building.name}</span>
            </div>
            
            <div className="flex items-center text-xs text-gray-600">
              <User className="h-3 w-3 mr-1" />
              <span className="truncate">{task.interventionRequest.client?.name || 'Client inconnu'}</span>
            </div>

            {task.scheduledAt && (
              <div className="flex items-center text-xs text-gray-600">
                <Calendar className="h-3 w-3 mr-1" />
                <span>
                  {format(new Date(task.scheduledAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                </span>
              </div>
            )}

            <div className="flex items-center text-xs text-gray-600">
              <Clock className="h-3 w-3 mr-1" />
              <span>{task.estimatedDuration} min</span>
            </div>

            {task.assignments.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {task.assignments.slice(0, 2).map((assignment, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {assignment.technician.name.split(' ')[0]}
                  </Badge>
                ))}
                {task.assignments.length > 2 && (
                  <Badge variant="outline" className="text-xs">
                    +{task.assignments.length - 2}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function PlannerKanbanPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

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

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const taskId = active.id as string
      const newStatus = over.id as "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"

      try {
        const response = await fetch(`/api/tasks/${taskId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        })

        if (response.ok) {
          await fetchTasks()
        }
      } catch (error) {
        console.error("Erreur lors de la mise à jour du statut:", error)
      }
    }
  }

  const todoTasks = tasks.filter(task => task.status === "TODO")
  const inProgressTasks = tasks.filter(task => task.status === "IN_PROGRESS")
  const completedTasks = tasks.filter(task => task.status === "COMPLETED")
  const cancelledTasks = tasks.filter(task => task.status === "CANCELLED")

  const columns = [
    { id: "TODO", title: "À faire", tasks: todoTasks, color: "bg-gray-100" },
    { id: "IN_PROGRESS", title: "En cours", tasks: inProgressTasks, color: "bg-blue-100" },
    { id: "COMPLETED", title: "Terminées", tasks: completedTasks, color: "bg-green-100" },
    { id: "CANCELLED", title: "Annulées", tasks: cancelledTasks, color: "bg-red-100" },
  ]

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
            <h1 className="text-3xl font-bold text-gray-900">Tableau Kanban</h1>
            <p className="text-gray-600 mt-2">Suivez l'avancement des interventions en temps réel</p>
          </div>
          <Link href="/planner/tasks">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle tâche
            </Button>
          </Link>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {columns.map((column) => (
            <Card key={column.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <div className={`w-4 h-4 rounded ${column.color}`}></div>
                  {column.title}
                </CardTitle>
                <CardDescription>{column.tasks.length} tâche(s)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{column.tasks.length}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="grid md:grid-cols-4 gap-6">
              {columns.map((column) => (
                <div key={column.id} className="space-y-4">
                  <div className={`p-3 rounded-lg ${column.color}`}>
                    <h3 className="font-semibold text-gray-900">{column.title}</h3>
                    <p className="text-sm text-gray-600">{column.tasks.length} tâche(s)</p>
                  </div>
                  
                  <div className="min-h-[400px] max-h-[600px] overflow-y-auto">
                    <SortableContext
                      items={column.tasks.map(task => task.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {column.tasks.map((task) => (
                        <SortableTaskCard key={task.id} task={task} />
                      ))}
                    </SortableContext>
                    
                    {column.tasks.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        <KanbanIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Aucune tâche</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </DndContext>
        )}
      </main>
    </div>
  )
}
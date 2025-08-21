"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Wrench, Calendar, KanbanIcon, Users, Clock } from "lucide-react"
import Link from "next/link"

export default function PlannerDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "PLANNER") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Espace Planificateur</h1>
          <p className="text-gray-600 mt-2">Planifiez et assignez les interventions</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Demandes</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">En attente de traitement</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tâches</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">Tâches actives</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Techniciens</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">Techniciens disponibles</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Aujourd'hui</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">Interventions aujourd'hui</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Demandes d'intervention</CardTitle>
              <CardDescription>
                Consultez et traitez les nouvelles demandes des clients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner/requests">
                <Button className="w-full">
                  <FileText className="h-4 w-4 mr-2" />
                  Voir les demandes
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Planning</CardTitle>
              <CardDescription>
                Planifiez les interventions dans le calendrier
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner/calendar">
                <Button className="w-full">
                  <Calendar className="h-4 w-4 mr-2" />
                  Accéder au calendrier
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Kanban</CardTitle>
              <CardDescription>
                Suivez l'avancement des interventions avec le tableau Kanban
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner/kanban">
                <Button className="w-full">
                  <KanbanIcon className="h-4 w-4 mr-2" />
                  Voir le Kanban
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gestion des tâches</CardTitle>
              <CardDescription>
                Gérez toutes les tâches et interventions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner/tasks">
                <Button variant="outline" className="w-full">
                  <Wrench className="h-4 w-4 mr-2" />
                  Gérer les tâches
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Techniciens</CardTitle>
              <CardDescription>
                Gérez les techniciens et leurs disponibilités
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner/technicians">
                <Button variant="outline" className="w-full">
                  <Users className="h-4 w-4 mr-2" />
                  Gérer les techniciens
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Statistiques</CardTitle>
              <CardDescription>
                Consultez les statistiques de planification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button variant="outline" className="w-full">
                Voir les statistiques
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
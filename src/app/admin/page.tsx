"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, Building, Wrench, Calendar, Plus, RefreshCw } from "lucide-react"
import Link from "next/link"

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState({
    users: 0,
    buildings: 0,
    interventions: 0,
    tasks: 0
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "ADMIN") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchDashboardStats()
    }
  }, [session])

  const fetchDashboardStats = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    
    try {
      // Récupérer les utilisateurs
      const usersResponse = await fetch("/api/users")
      const usersData = usersResponse.ok ? await usersResponse.json() : []
      
      // Récupérer les bâtiments
      const buildingsResponse = await fetch("/api/buildings")
      const buildingsData = buildingsResponse.ok ? await buildingsResponse.json() : []
      
      // Récupérer les demandes d'intervention
      const interventionsResponse = await fetch("/api/intervention-requests")
      const interventionsData = interventionsResponse.ok ? await interventionsResponse.json() : []
      
      // Récupérer les tâches
      const tasksResponse = await fetch("/api/tasks")
      const tasksData = tasksResponse.ok ? await tasksResponse.json() : []
      
      setStats({
        users: Array.isArray(usersData) ? usersData.length : 0,
        buildings: Array.isArray(buildingsData) ? buildingsData.length : 0,
        interventions: Array.isArray(interventionsData) ? 
          interventionsData.filter((i: any) => i.status !== "COMPLETED").length : 0,
        tasks: Array.isArray(tasksData) ? 
          tasksData.filter((t: any) => t.status !== "COMPLETED").length : 0
      })
    } catch (error) {
      console.error("Erreur lors de la récupération des statistiques:", error)
      // En cas d'erreur, on garde les valeurs à 0
      setStats({
        users: 0,
        buildings: 0,
        interventions: 0,
        tasks: 0
      })
    } finally {
      if (isManualRefresh) {
        setIsRefreshing(false)
      } else {
        setIsLoading(false)
      }
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!session || session.user.role !== "ADMIN") {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Tableau de bord Administrateur</h1>
            <p className="text-gray-600 mt-2">Gérez l'ensemble de la plateforme</p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => fetchDashboardStats(true)}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Actualisation...' : 'Actualiser'}
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Utilisateurs</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.users}</div>
              <p className="text-xs text-muted-foreground">Total utilisateurs</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Bâtiments</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.buildings}</div>
              <p className="text-xs text-muted-foreground">Bâtiments enregistrés</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Interventions</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.interventions}</div>
              <p className="text-xs text-muted-foreground">Demandes en cours</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tâches</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.tasks}</div>
              <p className="text-xs text-muted-foreground">Tâches actives</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Gestion des utilisateurs</CardTitle>
              <CardDescription>
                Créez et gérez les comptes clients, techniciens et planificateurs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/admin/users">
                <Button className="w-full">
                  <Users className="h-4 w-4 mr-2" />
                  Gérer les utilisateurs
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gestion des bâtiments</CardTitle>
              <CardDescription>
                Créez et gérez les bâtiments associés aux clients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/admin/buildings">
                <Button className="w-full">
                  <Building className="h-4 w-4 mr-2" />
                  Gérer les bâtiments
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Vue planificateur</CardTitle>
              <CardDescription>
                Accédez à l'interface de planification des interventions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/planner">
                <Button className="w-full">
                  <Calendar className="h-4 w-4 mr-2" />
                  Accéder au planning
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Statistiques</CardTitle>
              <CardDescription>
                Consultez les statistiques d'utilisation de la plateforme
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
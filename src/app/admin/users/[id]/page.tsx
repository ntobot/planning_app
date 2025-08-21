"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, User, Mail, Building, Calendar, Edit, Trash2, Shield } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { useParams } from "next/navigation"

interface User {
  id: string
  name: string
  email: string
  role: "ADMIN" | "CLIENT" | "TECHNICIAN" | "PLANNER"
  createdAt: string
  buildings?: {
    id: string
    name: string
    address: string
  }[]
  assignedTasks?: {
    id: string
    task: {
      id: string
      subject: string
      status: string
    }
  }[]
}

export default function UserDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "ADMIN") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (params.id && session?.user?.id) {
      fetchUser()
    }
  }, [params.id, session])

  const fetchUser = async () => {
    try {
      const response = await fetch(`/api/users/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setUser(data)
      } else if (response.status === 404) {
        setError("Utilisateur non trouvé")
      } else {
        setError("Erreur lors de la récupération des informations")
      }
    } catch (error) {
      console.error("Erreur:", error)
      setError("Erreur lors de la récupération des informations")
    } finally {
      setIsLoading(false)
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case "ADMIN": return "bg-purple-100 text-purple-800"
      case "CLIENT": return "bg-blue-100 text-blue-800"
      case "TECHNICIAN": return "bg-green-100 text-green-800"
      case "PLANNER": return "bg-orange-100 text-orange-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getRoleText = (role: string) => {
    switch (role) {
      case "ADMIN": return "Administrateur"
      case "CLIENT": return "Client"
      case "TECHNICIAN": return "Technicien"
      case "PLANNER": return "Planificateur"
      default: return role
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (!session || session.user.role !== "ADMIN") {
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        </main>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{error || "Utilisateur non trouvé"}</h3>
            <Link href="/admin/users">
              <Button>Retour à la liste</Button>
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
          <Link href="/admin/users" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour à la liste des utilisateurs
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl">{user.name}</CardTitle>
                    <CardDescription className="mt-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        {user.email}
                      </div>
                    </CardDescription>
                  </div>
                  <Badge className={getRoleColor(user.role)}>
                    {getRoleText(user.role)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Informations générales</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">Nom:</span>
                          <span>{user.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">Email:</span>
                          <span>{user.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">Rôle:</span>
                          <Badge className={getRoleColor(user.role)}>
                            {getRoleText(user.role)}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">Inscrit le:</span>
                          <span>{format(new Date(user.createdAt), "dd MMMM yyyy", { locale: fr })}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Statistiques</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">Bâtiments:</span>
                          <span>{user.buildings?.length || 0}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">Tâches assignées:</span>
                          <span>{user.assignedTasks?.length || 0}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-6 border-t">
                  <Link href={`/admin/users/${user.id}/edit`}>
                    <Button>
                      <Edit className="h-4 w-4 mr-2" />
                      Modifier
                    </Button>
                  </Link>
                  {user.role !== "ADMIN" && (
                    <Button variant="destructive">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Supprimer
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {user.buildings && user.buildings.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Bâtiments associés</CardTitle>
                  <CardDescription>
                    Bâtiments gérés par cet utilisateur
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {user.buildings.map((building) => (
                      <div key={building.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{building.name}</h4>
                          <p className="text-sm text-gray-600">{building.address}</p>
                        </div>
                        <Button variant="outline" size="sm">
                          Voir les détails
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {user.assignedTasks && user.assignedTasks.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Tâches assignées</CardTitle>
                  <CardDescription>
                    Tâches actuellement assignées à cet utilisateur
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {user.assignedTasks.map((assignedTask) => (
                      <div key={assignedTask.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{assignedTask.task.subject}</h4>
                          <Badge variant="outline" className="mt-1">
                            {assignedTask.task.status}
                          </Badge>
                        </div>
                        <Button variant="outline" size="sm">
                          Voir la tâche
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Actions rapides</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href={`/admin/users/${user.id}/edit`} className="w-full">
                  <Button className="w-full" variant="outline">
                    <Edit className="h-4 w-4 mr-2" />
                    Modifier le profil
                  </Button>
                </Link>
                {user.role === "CLIENT" && (
                  <Link href={`/admin/buildings?client=${user.id}`} className="w-full">
                    <Button className="w-full" variant="outline">
                      <Building className="h-4 w-4 mr-2" />
                      Gérer les bâtiments
                    </Button>
                  </Link>
                )}
                {user.role === "TECHNICIAN" && (
                  <Link href={`/planner/tasks?technician=${user.id}`} className="w-full">
                    <Button className="w-full" variant="outline">
                      <Calendar className="h-4 w-4 mr-2" />
                      Voir les tâches
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
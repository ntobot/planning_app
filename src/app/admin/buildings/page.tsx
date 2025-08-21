"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Building, Plus, Search, MapPin, User, Calendar, FileText, Trash2 } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { toast } from "sonner"

interface Building {
  id: string
  name: string
  address: string
  description?: string
  createdAt: string
  client: {
    id: string
    name: string
    email: string
  }
  interventionRequests: {
    id: string
    subject: string
    status: string
    createdAt: string
  }[]
}

export default function AdminBuildingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [filteredBuildings, setFilteredBuildings] = useState<Building[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "ADMIN") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchBuildings()
    }
  }, [session])

  useEffect(() => {
    filterBuildings()
  }, [buildings, searchTerm])

  const fetchBuildings = async () => {
    try {
      const response = await fetch("/api/buildings")
      if (response.ok) {
        const data = await response.json()
        setBuildings(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des bâtiments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterBuildings = () => {
    let filtered = buildings

    if (searchTerm) {
      filtered = filtered.filter(building =>
        building.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        building.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (building.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
      )
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    setFilteredBuildings(filtered)
  }

  const handleDeleteBuilding = async (buildingId: string, buildingName: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer le bâtiment "${buildingName}" ?`)) {
      return
    }

    try {
      const response = await fetch(`/api/buildings/${buildingId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Bâtiment supprimé avec succès")
        // Rafraîchir la liste des bâtiments
        fetchBuildings()
      } else {
        const data = await response.json()
        toast.error(data.error || "Erreur lors de la suppression du bâtiment")
      }
    } catch (error) {
      console.error("Erreur:", error)
      toast.error("Erreur lors de la suppression du bâtiment")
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

  const totalRequests = buildings.reduce((sum, building) => sum + (building.interventionRequests?.length || 0), 0)
  const pendingRequests = buildings.reduce((sum, building) => 
    sum + (building.interventionRequests?.filter(r => r.status === "PENDING")?.length || 0), 0
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/admin" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au tableau de bord
          </Link>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestion des bâtiments</h1>
            <p className="text-gray-600 mt-2">Créez et gérez les bâtiments associés aux clients</p>
          </div>
          <Link href="/admin/buildings/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter un bâtiment
            </Button>
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total bâtiments</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{buildings.length}</div>
              <p className="text-xs text-muted-foreground">Bâtiments enregistrés</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Demandes</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalRequests}</div>
              <p className="text-xs text-muted-foreground">Total demandes</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">En attente</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingRequests}</div>
              <p className="text-xs text-muted-foreground">Demandes en attente</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Liste des bâtiments</CardTitle>
            <CardDescription>
              Consultez et gérez tous les bâtiments de la plateforme
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 mb-6">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Rechercher un bâtiment..."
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
                {filteredBuildings.length === 0 ? (
                  <div className="text-center py-12">
                    <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun bâtiment trouvé</h3>
                    <p className="text-gray-600 mb-4">Aucun bâtiment ne correspond à votre recherche</p>
                    <Link href="/admin/buildings/create">
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Ajouter un bâtiment
                      </Button>
                    </Link>
                  </div>
                ) : (
                  filteredBuildings.map((building) => (
                    <Card key={building.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-lg">{building.name}</CardTitle>
                            <CardDescription className="mt-1">
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                {building.address}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <User className="h-4 w-4" />
                                {building.client ? (
                                  <span>{building.client.name} ({building.client.email})</span>
                                ) : (
                                  <span className="text-gray-500">Aucun client assigné</span>
                                )}
                              </div>
                            </CardDescription>
                          </div>
                          <Badge variant="outline">
                            {(building.interventionRequests?.length || 0)} demande(s)
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {building.description && (
                            <p className="text-gray-700">{building.description}</p>
                          )}
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Ajouté le:</span>
                              <span className="ml-2">
                                {format(new Date(building.createdAt), "dd MMMM yyyy", { locale: fr })}
                              </span>
                            </div>
                            
                            <div>
                              <span className="font-medium">Demandes:</span>
                              <span className="ml-2">{(building.interventionRequests?.length || 0)}</span>
                            </div>
                          </div>

                          {(building.interventionRequests?.length || 0) > 0 && (
                            <div className="border-t pt-4">
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="h-4 w-4 text-blue-600" />
                                <span className="font-medium">Demandes récentes</span>
                              </div>
                              <div className="space-y-2">
                                {building.interventionRequests.slice(0, 3).map((request) => (
                                  <div key={request.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                    <div className="flex-1">
                                      <p className="font-medium text-sm">{request.subject}</p>
                                      <p className="text-xs text-gray-500">
                                        {format(new Date(request.createdAt), "dd/MM/yyyy", { locale: fr })}
                                      </p>
                                    </div>
                                    <Badge className={
                                      request.status === "PENDING" ? "bg-gray-100 text-gray-800" :
                                      request.status === "PROCESSING" ? "bg-blue-100 text-blue-800" :
                                      request.status === "SCHEDULED" ? "bg-green-100 text-green-800" :
                                      "bg-gray-100 text-gray-800"
                                    }>
                                      {request.status === "PENDING" && "En attente"}
                                      {request.status === "PROCESSING" && "En traitement"}
                                      {request.status === "SCHEDULED" && "Planifiée"}
                                      {request.status === "COMPLETED" && "Terminée"}
                                    </Badge>
                                  </div>
                                ))}
                                {(building.interventionRequests?.length || 0) > 3 && (
                                  <p className="text-sm text-gray-500 text-center">
                                    +{(building.interventionRequests?.length || 0) - 3} demande(s) supplémentaire(s)
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="flex gap-2 pt-2">
                            <Link href={`/admin/buildings/${building.id}`}>
                              <Button variant="outline" size="sm">
                                Voir les détails
                              </Button>
                            </Link>
                            <Link href={`/admin/buildings/${building.id}/edit`}>
                              <Button variant="outline" size="sm">
                                Modifier
                              </Button>
                            </Link>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-red-600 hover:text-red-700"
                              onClick={() => handleDeleteBuilding(building.id, building.name)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Supprimer
                            </Button>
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
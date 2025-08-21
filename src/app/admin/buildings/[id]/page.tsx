"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Building, MapPin, FileText, User, Calendar, Edit, Trash2, FileText as FileIcon } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { useParams } from "next/navigation"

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

export default function BuildingDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const [building, setBuilding] = useState<Building | null>(null)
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
      fetchBuilding()
    }
  }, [params.id, session])

  const fetchBuilding = async () => {
    try {
      const response = await fetch(`/api/buildings/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setBuilding(data)
      } else if (response.status === 404) {
        setError("Bâtiment non trouvé")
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING": return "bg-gray-100 text-gray-800"
      case "PROCESSING": return "bg-blue-100 text-blue-800"
      case "SCHEDULED": return "bg-green-100 text-green-800"
      case "COMPLETED": return "bg-purple-100 text-purple-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "PENDING": return "En attente"
      case "PROCESSING": return "En traitement"
      case "SCHEDULED": return "Planifiée"
      case "COMPLETED": return "Terminée"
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

  if (error || !building) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{error || "Bâtiment non trouvé"}</h3>
            <Link href="/admin/buildings">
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
          <Link href="/admin/buildings" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour à la liste des bâtiments
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl">{building.name}</CardTitle>
                    <CardDescription className="mt-2">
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
                <div className="space-y-6">
                  {building.description && (
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                      <p className="text-gray-700">{building.description}</p>
                    </div>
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

                  <div className="flex gap-2 pt-4 border-t">
                    <Link href={`/admin/buildings/${building.id}/edit`}>
                      <Button>
                        <Edit className="h-4 w-4 mr-2" />
                        Modifier
                      </Button>
                    </Link>
                    <Button variant="destructive">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Supprimer
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {(building.interventionRequests?.length || 0) > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Demandes d'intervention</CardTitle>
                  <CardDescription>
                    Demandes associées à ce bâtiment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {building.interventionRequests.map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{request.subject}</h4>
                          <p className="text-sm text-gray-500">
                            {format(new Date(request.createdAt), "dd/MM/yyyy", { locale: fr })}
                          </p>
                        </div>
                        <Badge className={getStatusColor(request.status)}>
                          {getStatusText(request.status)}
                        </Badge>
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
                <Link href={`/admin/buildings/${building.id}/edit`} className="w-full">
                  <Button className="w-full" variant="outline">
                    <Edit className="h-4 w-4 mr-2" />
                    Modifier le bâtiment
                  </Button>
                </Link>
                <Link href={`/client/requests?building=${building.id}`} className="w-full">
                  <Button className="w-full" variant="outline">
                    <FileIcon className="h-4 w-4 mr-2" />
                    Voir les demandes
                  </Button>
                </Link>
                <Link href={`/admin/users/${building.client.id}`} className="w-full">
                  <Button className="w-full" variant="outline">
                    <User className="h-4 w-4 mr-2" />
                    Voir le client
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Building, MapPin, Plus, FileText } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { fr } from "date-fns/locale"

interface Building {
  id: string
  name: string
  address: string
  description?: string
  createdAt: string
  interventionRequests: {
    id: string
    subject: string
    status: string
    createdAt: string
  }[]
}

export default function ClientBuildingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "CLIENT") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (session?.user?.id) {
      fetchBuildings()
    }
  }, [session])

  const fetchBuildings = async () => {
    try {
      const response = await fetch(`/api/buildings?clientId=${session.user.id}`)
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING": return "bg-gray-100 text-gray-800"
      case "PROCESSING": return "bg-blue-100 text-blue-800"
      case "SCHEDULED": return "bg-green-100 text-green-800"
      case "COMPLETED": return "bg-green-100 text-green-800"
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

  if (!session || session.user.role !== "CLIENT") {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/client" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour au tableau de bord
          </Link>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mes bâtiments</h1>
            <p className="text-gray-600 mt-2">Gérez les informations de vos bâtiments et consultez les demandes associées</p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Ajouter un bâtiment
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {buildings.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Building className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun bâtiment</h3>
                  <p className="text-gray-600 mb-4">Vous n'avez pas encore ajouté de bâtiment à votre compte</p>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Ajouter un bâtiment
                  </Button>
                </CardContent>
              </Card>
            ) : (
              buildings.map((building) => (
                <Card key={building.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Building className="h-5 w-5 text-green-600" />
                          {building.name}
                        </CardTitle>
                        <CardDescription className="mt-1 flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {building.address}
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
                      
                      <div className="text-sm text-gray-500">
                        Ajouté le {format(new Date(building.createdAt), "dd MMMM yyyy", { locale: fr })}
                      </div>

                      {(building.interventionRequests?.length || 0) > 0 && (
                        <div className="border-t pt-4">
                          <div className="flex items-center gap-2 mb-3">
                            <FileText className="h-4 w-4 text-blue-600" />
                            <span className="font-medium">Demandes récentes</span>
                          </div>
                          <div className="space-y-2">
                            {building.interventionRequests?.slice(0, 3).map((request) => (
                              <div key={request.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                <div className="flex-1">
                                  <p className="font-medium text-sm">{request.subject}</p>
                                  <p className="text-xs text-gray-500">
                                    {format(new Date(request.createdAt), "dd/MM/yyyy", { locale: fr })}
                                  </p>
                                </div>
                                <Badge className={getStatusColor(request.status)}>
                                  {getStatusText(request.status)}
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
                        <Link href={`/client/new-request?buildingId=${building.id}`}>
                          <Button variant="outline" size="sm">
                            <FileText className="h-4 w-4 mr-2" />
                            Nouvelle demande
                          </Button>
                        </Link>
                        <Button variant="outline" size="sm">
                          Modifier
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  )
}
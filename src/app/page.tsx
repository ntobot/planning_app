"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building, Calendar, Kanban, Users, Wrench } from "lucide-react"

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "authenticated") {
      switch (session.user.role) {
        case "ADMIN":
          router.push("/admin")
          break
        case "CLIENT":
          router.push("/client")
          break
        case "TECHNICIAN":
          router.push("/technician")
          break
        case "PLANNER":
          router.push("/planner")
          break
      }
    }
  }, [status, session, router])

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    )
  }

  if (status === "authenticated") {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Gestion des Interventions
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Plateforme collaborative pour la gestion des demandes d'intervention techniques
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                Clients
              </CardTitle>
              <CardDescription>
                Soumettez vos demandes d'intervention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => router.push("/auth/signin")}>
                Accès Client
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-orange-600" />
                Techniciens
              </CardTitle>
              <CardDescription>
                Gérez vos interventions assignées
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => router.push("/auth/signin")}>
                Accès Technicien
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-600" />
                Planificateurs
              </CardTitle>
              <CardDescription>
                Planifiez et assignez les interventions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => router.push("/auth/signin")}>
                Accès Planificateur
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5 text-green-600" />
                Administrateurs
              </CardTitle>
              <CardDescription>
                Gérez l'ensemble de la plateforme
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => router.push("/auth/signin")}>
                Accès Admin
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold mb-6">Fonctionnalités principales</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-green-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Building className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="font-semibold mb-2">Demandes d'intervention</h3>
              <p className="text-gray-600">
                Les clients peuvent soumettre des demandes détaillées avec pièces jointes
              </p>
            </div>
            <div className="text-center">
              <div className="bg-blue-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Calendar className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="font-semibold mb-2">Planning intelligent</h3>
              <p className="text-gray-600">
                Vue calendrier et gestion des conflits d'horaire
              </p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Kanban className="h-8 w-8 text-purple-600" />
              </div>
              <h3 className="font-semibold mb-2">Suivi en temps réel</h3>
              <p className="text-gray-600">
                Tableau de bord et vue Kanban pour un suivi optimal
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
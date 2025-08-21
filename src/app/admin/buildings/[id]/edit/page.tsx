"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Building, MapPin, FileText, User, Save } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { useParams } from "next/navigation"

interface Client {
  id: string
  name: string
  email: string
}

interface Building {
  id: string
  name: string
  address: string
  description?: string
  clientId?: string
  createdAt: string
}

export default function EditBuildingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const [building, setBuilding] = useState<Building | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    description: "",
    clientId: ""
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "ADMIN") {
      router.push("/auth/signin")
    }
  }, [session, status, router])

  useEffect(() => {
    if (params.id && session?.user?.id) {
      fetchBuilding()
      fetchClients()
    }
  }, [params.id, session])

  const fetchBuilding = async () => {
    try {
      const response = await fetch(`/api/buildings/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setBuilding(data)
        setFormData({
          name: data.name,
          address: data.address,
          description: data.description || "",
          clientId: data.clientId || ""
        })
      } else if (response.status === 404) {
        setError("Bâtiment non trouvé")
      } else {
        setError("Erreur lors de la récupération des informations")
      }
    } catch (error) {
      console.error("Erreur:", error)
      setError("Erreur lors de la récupération des informations")
    } finally {
      setIsFetching(false)
    }
  }

  const fetchClients = async () => {
    try {
      const response = await fetch("/api/users?role=CLIENT")
      if (response.ok) {
        const data = await response.json()
        setClients(data)
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des clients:", error)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Le nom est requis"
    }

    if (!formData.address.trim()) {
      newErrors.address = "L'adresse est requise"
    }



    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`/api/buildings/${params.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast.success("Bâtiment mis à jour avec succès")
        router.push("/admin/buildings")
      } else {
        const data = await response.json()
        toast.error(data.error || "Erreur lors de la mise à jour du bâtiment")
      }
    } catch (error) {
      console.error("Erreur:", error)
      toast.error("Erreur lors de la mise à jour du bâtiment")
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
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

  if (isFetching) {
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
          <Link href={`/admin/buildings/${building.id}`} className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux détails du bâtiment
          </Link>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Modifier le bâtiment</CardTitle>
              <CardDescription>
                Mettez à jour les informations de {building.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom du bâtiment</Label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="name"
                      type="text"
                      placeholder="Bureau principal, Entrepôt A, etc."
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      className={`pl-10 ${errors.name ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Adresse</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="address"
                      type="text"
                      placeholder="123 Rue de la République, 75001 Paris"
                      value={formData.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      className={`pl-10 ${errors.address ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.address && <p className="text-sm text-red-600">{errors.address}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (optionnel)</Label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-3 text-gray-400 h-4 w-4" />
                    <Textarea
                      id="description"
                      placeholder="Description du bâtiment, informations supplémentaires..."
                      value={formData.description}
                      onChange={(e) => handleInputChange("description", e.target.value)}
                      className="pl-10 min-h-[100px]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client">Client (optionnel)</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 z-10" />
                    <Select value={formData.clientId} onValueChange={(value) => handleInputChange("clientId", value)}>
                      <SelectTrigger className="pl-10">
                        <SelectValue placeholder="Sélectionner un client (optionnel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Aucun client assigné</SelectItem>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.name} ({client.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="submit" disabled={isLoading} className="flex-1">
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? "Mise à jour en cours..." : "Mettre à jour le bâtiment"}
                  </Button>
                  <Link href={`/admin/buildings/${building.id}`}>
                    <Button type="button" variant="outline">
                      Annuler
                    </Button>
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
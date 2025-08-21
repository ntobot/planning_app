"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, User, Mail, Lock, Shield, Save, Building } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

export default function CreateUserPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [buildings, setBuildings] = useState<any[]>([])
  const [selectedBuildings, setSelectedBuildings] = useState<string[]>([])
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: ""
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (status === "loading") return
    if (!session || session.user.role !== "ADMIN") {
      router.push("/auth/signin")
      return
    }

    // Fetch buildings when component mounts and user is authenticated
    const fetchBuildings = async () => {
      try {
        const response = await fetch("/api/buildings")
        if (response.ok) {
          const data = await response.json()
          // Filter buildings that don't have a client assigned
          const unassignedBuildings = data.filter((building: any) => !building.clientId)
          setBuildings(unassignedBuildings || [])
        } else {
          console.error("Failed to fetch buildings:", response.status, response.statusText)
          setBuildings([])
        }
      } catch (error) {
        console.error("Error fetching buildings:", error)
        setBuildings([])
      }
    }
    fetchBuildings()
  }, [session, status, router])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Le nom est requis"
    }

    if (!formData.email.trim()) {
      newErrors.email = "L'email est requis"
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "L'email est invalide"
    }

    if (!formData.password) {
      newErrors.password = "Le mot de passe est requis"
    } else if (formData.password.length < 6) {
      newErrors.password = "Le mot de passe doit contenir au moins 6 caractères"
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Les mots de passe ne correspondent pas"
    }

    if (!formData.role) {
      newErrors.role = "Le rôle est requis"
    }

    if (formData.role === "CLIENT" && selectedBuildings.length === 0) {
      newErrors.buildings = "Veuillez sélectionner au moins un bâtiment pour le client"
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
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          buildingIds: formData.role === "CLIENT" ? selectedBuildings : []
        }),
      })

      if (response.ok) {
        toast.success("Utilisateur créé avec succès")
        router.push("/admin/users")
      } else {
        const data = await response.json()
        toast.error(data.error || "Erreur lors de la création de l'utilisateur")
      }
    } catch (error) {
      console.error("Erreur:", error)
      toast.error("Erreur lors de la création de l'utilisateur")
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
    // Reset building selection when role changes
    if (field === "role" && value !== "CLIENT") {
      setSelectedBuildings([])
    }
  }

  const handleBuildingChange = (buildingId: string, checked: boolean) => {
    if (checked) {
      setSelectedBuildings(prev => [...prev, buildingId])
    } else {
      setSelectedBuildings(prev => prev.filter(id => id !== buildingId))
    }
    // Clear building error when user selects a building
    if (errors.buildings) {
      setErrors(prev => ({ ...prev, buildings: "" }))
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

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Créer un nouvel utilisateur</CardTitle>
              <CardDescription>
                Remplissez les informations pour créer un nouveau compte utilisateur
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom complet</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="name"
                      type="text"
                      placeholder="Jean Dupont"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      className={`pl-10 ${errors.name ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="jean.dupont@example.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className={`pl-10 ${errors.email ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-red-600">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
                      className={`pl-10 ${errors.password ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.password && <p className="text-sm text-red-600">{errors.password}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                      className={`pl-10 ${errors.confirmPassword ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.confirmPassword && <p className="text-sm text-red-600">{errors.confirmPassword}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">Rôle</Label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 z-10" />
                    <Select value={formData.role} onValueChange={(value) => handleInputChange("role", value)}>
                      <SelectTrigger className={`pl-10 ${errors.role ? "border-red-500" : ""}`}>
                        <SelectValue placeholder="Sélectionner un rôle" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CLIENT">Client</SelectItem>
                        <SelectItem value="TECHNICIAN">Technicien</SelectItem>
                        <SelectItem value="PLANNER">Planificateur</SelectItem>
                        <SelectItem value="ADMIN">Administrateur</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {errors.role && <p className="text-sm text-red-600">{errors.role}</p>}
                </div>

                {formData.role === "CLIENT" && (
                  <div className="space-y-2">
                    <Label>Bâtiments assignés</Label>
                    <div className="space-y-3 max-h-60 overflow-y-auto border rounded-lg p-4">
                      {(!Array.isArray(buildings) || buildings.length === 0) ? (
                        <div className="text-center py-4">
                          <Building className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                          <p className="text-sm text-gray-500">Aucun bâtiment disponible</p>
                          <p className="text-xs text-gray-400 mt-1">
                            Tous les bâtiments sont déjà assignés à des clients
                          </p>
                        </div>
                      ) : (
                        buildings.map((building) => (
                          <div key={building.id} className="flex items-center space-x-3">
                            <Checkbox
                              id={`building-${building.id}`}
                              checked={selectedBuildings.includes(building.id)}
                              onCheckedChange={(checked) => handleBuildingChange(building.id, checked as boolean)}
                            />
                            <div className="flex-1">
                              <Label htmlFor={`building-${building.id}`} className="text-sm font-medium cursor-pointer">
                                {building.name}
                              </Label>
                              <p className="text-xs text-gray-500">{building.address}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    {errors.buildings && <p className="text-sm text-red-600">{errors.buildings}</p>}
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <Button type="submit" disabled={isLoading} className="flex-1">
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? "Création en cours..." : "Créer l'utilisateur"}
                  </Button>
                  <Link href="/admin/users">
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
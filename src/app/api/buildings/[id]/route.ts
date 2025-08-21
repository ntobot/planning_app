import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const building = await db.building.findUnique({
      where: {
        id: params.id
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        interventionRequests: {
          select: {
            id: true,
            subject: true,
            status: true,
            createdAt: true
          }
        }
      }
    })

    if (!building) {
      return NextResponse.json({ error: "Bâtiment non trouvé" }, { status: 404 })
    }

    // Vérifier les permissions
    if (session.user.role === "CLIENT" && building.clientId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    return NextResponse.json(building)
  } catch (error) {
    console.error("Erreur lors de la récupération du bâtiment:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { name, address, description, clientId } = await request.json()

    if (!name || !address) {
      return NextResponse.json({ error: "Nom et adresse requis" }, { status: 400 })
    }

    // Vérifier si le bâtiment existe
    const existingBuilding = await db.building.findUnique({
      where: {
        id: params.id
      }
    })

    if (!existingBuilding) {
      return NextResponse.json({ error: "Bâtiment non trouvé" }, { status: 404 })
    }

    // Mettre à jour le bâtiment
    const updatedBuilding = await db.building.update({
      where: {
        id: params.id
      },
      data: {
        name,
        address,
        description: description || null,
        clientId: clientId || null
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        interventionRequests: {
          select: {
            id: true,
            subject: true,
            status: true,
            createdAt: true
          }
        }
      }
    })

    return NextResponse.json(updatedBuilding)
  } catch (error) {
    console.error("Erreur lors de la mise à jour du bâtiment:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    // Vérifier si le bâtiment existe
    const existingBuilding = await db.building.findUnique({
      where: {
        id: params.id
      },
      include: {
        interventionRequests: true
      }
    })

    if (!existingBuilding) {
      return NextResponse.json({ error: "Bâtiment non trouvé" }, { status: 404 })
    }

    // Vérifier s'il y a des demandes d'intervention associées
    if (existingBuilding.interventionRequests?.length > 0) {
      return NextResponse.json({ 
        error: "Impossible de supprimer ce bâtiment car il a des demandes d'intervention associées" 
      }, { status: 400 })
    }

    // Supprimer le bâtiment
    await db.building.delete({
      where: {
        id: params.id
      }
    })

    return NextResponse.json({ message: "Bâtiment supprimé avec succès" })
  } catch (error) {
    console.error("Erreur lors de la suppression du bâtiment:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
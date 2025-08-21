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
    
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "PLANNER")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const user = await db.user.findUnique({
      where: {
        id: params.id
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        buildings: session.user.role === "ADMIN" ? {
          select: {
            id: true,
            name: true,
            address: true
          }
        } : false,
        assignedTasks: session.user.role === "ADMIN" ? {
          select: {
            id: true,
            task: {
              select: {
                id: true,
                subject: true,
                status: true
              }
            }
          }
        } : false
      }
    })

    if (!user) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 })
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error("Erreur lors de la récupération de l'utilisateur:", error)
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

    const { name, email, role } = await request.json()

    if (!name || !email || !role) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 })
    }

    // Vérifier si l'utilisateur existe
    const existingUser = await db.user.findUnique({
      where: {
        id: params.id
      }
    })

    if (!existingUser) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 })
    }

    // Vérifier si l'email est déjà utilisé par un autre utilisateur
    if (email !== existingUser.email) {
      const emailExists = await db.user.findUnique({
        where: {
          email: email,
          NOT: {
            id: params.id
          }
        }
      })

      if (emailExists) {
        return NextResponse.json({ error: "Un utilisateur avec cet email existe déjà" }, { status: 400 })
      }
    }

    // Mettre à jour l'utilisateur
    const updatedUser = await db.user.update({
      where: {
        id: params.id
      },
      data: {
        name,
        email,
        role
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    })

    return NextResponse.json(updatedUser)
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'utilisateur:", error)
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

    // Vérifier si l'utilisateur existe
    const existingUser = await db.user.findUnique({
      where: {
        id: params.id
      }
    })

    if (!existingUser) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 })
    }

    // Empêcher la suppression d'administrateurs
    if (existingUser.role === "ADMIN") {
      return NextResponse.json({ error: "Impossible de supprimer un administrateur" }, { status: 400 })
    }

    // Supprimer l'utilisateur
    await db.user.delete({
      where: {
        id: params.id
      }
    })

    return NextResponse.json({ message: "Utilisateur supprimé avec succès" })
  } catch (error) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
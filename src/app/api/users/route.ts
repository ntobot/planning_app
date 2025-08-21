import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import bcrypt from "bcryptjs"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "PLANNER")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role")
    const search = searchParams.get("search")

    let whereClause: any = {}

    if (role) {
      whereClause.role = role
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } }
      ]
    }

    const users = await db.user.findMany({
      where: whereClause,
      include: {
        buildings: {
          select: {
            id: true,
            name: true,
            address: true
          }
        },
        assignedTasks: {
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
        }
      },
      orderBy: {
        name: "asc"
      }
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { name, email, password, role, buildingIds } = await request.json()

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 })
    }

    // Si le rôle est CLIENT, vérifier que des bâtiments sont fournis
    if (role === "CLIENT" && (!buildingIds || !Array.isArray(buildingIds) || buildingIds.length === 0)) {
      return NextResponse.json({ error: "Au moins un bâtiment doit être assigné au client" }, { status: 400 })
    }

    // Vérifier si l'email existe déjà
    const existingUser = await db.user.findUnique({
      where: {
        email: email
      }
    })

    if (existingUser) {
      return NextResponse.json({ error: "Un utilisateur avec cet email existe déjà" }, { status: 400 })
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 12)

    // Créer l'utilisateur avec les bâtiments assignés si c'est un client
    const userData: any = {
      name,
      email,
      password: hashedPassword,
      role
    }

    if (role === "CLIENT" && buildingIds && Array.isArray(buildingIds)) {
      userData.buildings = {
        connect: buildingIds.map((id: string) => ({ id }))
      }
    }

    const user = await db.user.create({
      data: userData,
      include: {
        buildings: {
          select: {
            id: true,
            name: true,
            address: true
          }
        },
        assignedTasks: {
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
        }
      }
    })

    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    console.error("Erreur lors de la création de l'utilisateur:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
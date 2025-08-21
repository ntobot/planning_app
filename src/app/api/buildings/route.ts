import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get("clientId")

    if (session.user.role === "CLIENT") {
      // Les clients ne voient que leurs propres bâtiments
      const buildings = await db.building.findMany({
        where: {
          clientId: session.user.id
        },
        orderBy: {
          name: "asc"
        }
      })
      return NextResponse.json(buildings)
    } else if (session.user.role === "ADMIN" && clientId) {
      // Les admins peuvent voir les bâtiments d'un client spécifique
      const buildings = await db.building.findMany({
        where: {
          clientId: clientId
        },
        orderBy: {
          name: "asc"
        }
      })
      return NextResponse.json(buildings)
    } else if (session.user.role === "ADMIN") {
      // Les admins voient tous les bâtiments
      const buildings = await db.building.findMany({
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
        },
        orderBy: {
          name: "asc"
        }
      })
      return NextResponse.json(buildings)
    } else {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }
  } catch (error) {
    console.error("Erreur lors de la récupération des bâtiments:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "CLIENT")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { name, address, description, clientId } = await request.json()

    if (!name || !address) {
      return NextResponse.json({ error: "Nom et adresse requis" }, { status: 400 })
    }

    // Les clients peuvent seulement créer des bâtiments pour eux-mêmes
    // Les admins peuvent créer des bâtiments sans client assigné
    const finalClientId = session.user.role === "CLIENT" ? session.user.id : clientId

    // Pour les admins, le clientId est optionnel
    if (session.user.role === "ADMIN" && !clientId) {
      // Créer un bâtiment sans client assigné
      const building = await db.building.create({
        data: {
          name,
          address,
          description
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

      return NextResponse.json(building, { status: 201 })
    }

    if (!finalClientId) {
      return NextResponse.json({ error: "ID client requis" }, { status: 400 })
    }

    const building = await db.building.create({
      data: {
        name,
        address,
        description,
        clientId: finalClientId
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

    return NextResponse.json(building, { status: 201 })
  } catch (error) {
    console.error("Erreur lors de la création du bâtiment:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
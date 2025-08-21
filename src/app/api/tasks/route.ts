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
    const status = searchParams.get("status")
    const technicianId = searchParams.get("technicianId")

    let whereClause = {}

    if (session.user.role === "TECHNICIAN") {
      // Les techniciens ne voient que leurs tâches assignées
      whereClause = {
        technicianId: session.user.id
      }
    } else if (session.user.role === "CLIENT") {
      // Les clients ne voient que les tâches liées à leurs demandes
      whereClause = {
        interventionRequest: {
          clientId: session.user.id
        }
      }
    } else if (session.user.role === "PLANNER" || session.user.role === "ADMIN") {
      // Les planificateurs et admins voient toutes les tâches avec filtres optionnels
      if (status) {
        whereClause = {
          ...whereClause,
          status: status
        }
      }
      if (technicianId) {
        whereClause = {
          ...whereClause,
          technicianId: technicianId
        }
      }
    }

    const tasks = await db.task.findMany({
      where: whereClause,
      include: {
        interventionRequest: {
          include: {
            building: {
              select: {
                id: true,
                name: true,
                address: true
              }
            },
            client: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        technician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                role: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(tasks)
  } catch (error) {
    console.error("Erreur lors de la récupération des tâches:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { interventionRequestId, subject, description, estimatedDuration, technicianId, scheduledAt } = await request.json()

    if (!interventionRequestId || !subject || !description || !estimatedDuration) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 })
    }

    // Vérifier que la demande d'intervention existe
    const interventionRequest = await db.interventionRequest.findUnique({
      where: {
        id: interventionRequestId
      }
    })

    if (!interventionRequest) {
      return NextResponse.json({ error: "Demande d'intervention non trouvée" }, { status: 404 })
    }

    // Si un technicien est spécifié, vérifier qu'il existe et a le bon rôle
    if (technicianId) {
      const technician = await db.user.findFirst({
        where: {
          id: technicianId,
          role: "TECHNICIAN"
        }
      })

      if (!technician) {
        return NextResponse.json({ error: "Technicien non trouvé" }, { status: 404 })
      }
    }

    // Créer la tâche
    const task = await db.task.create({
      data: {
        interventionRequestId,
        subject,
        description,
        estimatedDuration,
        technicianId,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        status: "TODO"
      },
      include: {
        interventionRequest: {
          include: {
            building: {
              select: {
                id: true,
                name: true,
                address: true
              }
            },
            client: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        technician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    // Mettre à jour le statut de la demande d'intervention
    await db.interventionRequest.update({
      where: {
        id: interventionRequestId
      },
      data: {
        status: "PROCESSING"
      }
    })

    return NextResponse.json(task, { status: 201 })
  } catch (error) {
    console.error("Erreur lors de la création de la tâche:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
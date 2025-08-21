import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN" && session.user.role !== "TECHNICIAN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { status, technicianId, scheduledAt, subject, description, estimatedDuration } = await request.json()

    // Vérifier que la tâche existe
    const existingTask = await db.task.findUnique({
      where: {
        id: params.id
      },
      include: {
        interventionRequest: true
      }
    })

    if (!existingTask) {
      return NextResponse.json({ error: "Tâche non trouvée" }, { status: 404 })
    }

    // Les techniciens ne peuvent que mettre à jour le statut de leurs propres tâches
    if (session.user.role === "TECHNICIAN") {
      if (existingTask.technicianId !== session.user.id) {
        return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
      }
      // Les techniciens ne peuvent modifier que le statut
      if (status !== undefined && technicianId === undefined && scheduledAt === undefined && subject === undefined && description === undefined && estimatedDuration === undefined) {
        // C'est OK, le technicien ne modifie que le statut
      } else if (status !== undefined) {
        return NextResponse.json({ error: "Les techniciens ne peuvent modifier que le statut" }, { status: 403 })
      }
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

    // Préparer les données de mise à jour
    const updateData: any = {}
    if (status !== undefined) updateData.status = status
    if (technicianId !== undefined) updateData.technicianId = technicianId
    if (scheduledAt !== undefined) updateData.scheduledAt = scheduledAt ? new Date(scheduledAt) : null
    if (subject !== undefined) updateData.subject = subject
    if (description !== undefined) updateData.description = description
    if (estimatedDuration !== undefined) updateData.estimatedDuration = estimatedDuration

    // Si la tâche est marquée comme terminée, ajouter la date de complétion
    if (status === "COMPLETED" && existingTask.status !== "COMPLETED") {
      updateData.completedAt = new Date()
    }

    // Mettre à jour la tâche
    const updatedTask = await db.task.update({
      where: {
        id: params.id
      },
      data: updateData,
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
      }
    })

    // Mettre à jour le statut de la demande d'intervention en fonction du statut de la tâche
    if (status) {
      let requestStatus = existingTask.interventionRequest.status
      if (status === "COMPLETED") {
        requestStatus = "COMPLETED"
      } else if (status === "IN_PROGRESS") {
        requestStatus = "PROCESSING"
      } else if (status === "TODO" && scheduledAt) {
        requestStatus = "SCHEDULED"
      } else if (status === "TODO") {
        requestStatus = "PROCESSING"
      }

      await db.interventionRequest.update({
        where: {
          id: existingTask.interventionRequestId
        },
        data: {
          status: requestStatus
        }
      })
    }

    return NextResponse.json(updatedTask)
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la tâche:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || (session.user.role !== "PLANNER" && session.user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    // Vérifier que la tâche existe
    const existingTask = await db.task.findUnique({
      where: {
        id: params.id
      }
    })

    if (!existingTask) {
      return NextResponse.json({ error: "Tâche non trouvée" }, { status: 404 })
    }

    // Supprimer la tâche
    await db.task.delete({
      where: {
        id: params.id
      }
    })

    // Mettre à jour le statut de la demande d'intervention
    await db.interventionRequest.update({
      where: {
        id: existingTask.interventionRequestId
      },
      data: {
        status: "PENDING"
      }
    })

    return NextResponse.json({ message: "Tâche supprimée avec succès" })
  } catch (error) {
    console.error("Erreur lors de la suppression de la tâche:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
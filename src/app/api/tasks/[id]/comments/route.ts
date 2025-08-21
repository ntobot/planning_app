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

    // Vérifier que la tâche existe et que l'utilisateur a le droit d'y accéder
    const task = await db.task.findUnique({
      where: {
        id: params.id
      },
      include: {
        interventionRequest: true
      }
    })

    if (!task) {
      return NextResponse.json({ error: "Tâche non trouvée" }, { status: 404 })
    }

    // Vérifier les permissions
    if (session.user.role === "CLIENT" && task.interventionRequest.clientId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    if (session.user.role === "TECHNICIAN" && task.technicianId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    const comments = await db.comment.findMany({
      where: {
        taskId: params.id
      },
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
    })

    return NextResponse.json(comments)
  } catch (error) {
    console.error("Erreur lors de la récupération des commentaires:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { content } = await request.json()

    if (!content || !content.trim()) {
      return NextResponse.json({ error: "Le contenu du commentaire est requis" }, { status: 400 })
    }

    // Vérifier que la tâche existe et que l'utilisateur a le droit d'y accéder
    const task = await db.task.findUnique({
      where: {
        id: params.id
      },
      include: {
        interventionRequest: true
      }
    })

    if (!task) {
      return NextResponse.json({ error: "Tâche non trouvée" }, { status: 404 })
    }

    // Vérifier les permissions
    if (session.user.role === "CLIENT" && task.interventionRequest.clientId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    if (session.user.role === "TECHNICIAN" && task.technicianId !== session.user.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    // Créer le commentaire
    const comment = await db.comment.create({
      data: {
        content: content.trim(),
        authorId: session.user.id,
        taskId: params.id
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            role: true
          }
        }
      }
    })

    return NextResponse.json(comment, { status: 201 })
  } catch (error) {
    console.error("Erreur lors de la création du commentaire:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
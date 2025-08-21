import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { writeFile } from "fs/promises"
import path from "path"
import { v4 as uuidv4 } from "uuid"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    let whereClause = {}

    if (session.user.role === "CLIENT") {
      // Les clients ne voient que leurs propres demandes
      whereClause = {
        clientId: session.user.id
      }
    } else if (session.user.role === "PLANNER" || session.user.role === "ADMIN") {
      // Les planificateurs et admins voient toutes les demandes
      if (status) {
        whereClause = {
          status: status
        }
      }
    } else {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
    }

    const requests = await db.interventionRequest.findMany({
      where: whereClause,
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
        },
        task: {
          select: {
            id: true,
            status: true,
            scheduledAt: true
          }
        },
        files: {
          select: {
            id: true,
            filename: true,
            originalName: true,
            mimeType: true,
            size: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(requests)
  } catch (error) {
    console.error("Erreur lors de la récupération des demandes:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "CLIENT") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
    }

    const formData = await request.formData()
    const buildingId = formData.get("buildingId") as string
    const subject = formData.get("subject") as string
    const description = formData.get("description") as string
    const priority = formData.get("priority") as string
    const clientId = formData.get("clientId") as string
    const file = formData.get("file") as File | null

    if (!buildingId || !subject || !description || !priority || !clientId) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 })
    }

    // Vérifier que le bâtiment appartient bien au client
    const building = await db.building.findFirst({
      where: {
        id: buildingId,
        clientId: clientId
      }
    })

    if (!building) {
      return NextResponse.json({ error: "Bâtiment non trouvé ou non autorisé" }, { status: 404 })
    }

    // Créer la demande d'intervention
    const interventionRequest = await db.interventionRequest.create({
      data: {
        buildingId,
        subject,
        description,
        priority: priority as any,
        clientId,
        status: "PENDING"
      }
    })

    // Gérer le fichier si présent
    if (file && file.size > 0) {
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)

      // Créer un nom de fichier unique
      const fileExtension = path.extname(file.name)
      const fileName = `${uuidv4()}${fileExtension}`
      const filePath = path.join(process.cwd(), "public", "uploads", fileName)

      // Écrire le fichier
      await writeFile(filePath, buffer)

      // Enregistrer le fichier dans la base de données
      await db.file.create({
        data: {
          filename: fileName,
          originalName: file.name,
          path: `/uploads/${fileName}`,
          size: file.size,
          mimeType: file.type,
          interventionRequestId: interventionRequest.id
        }
      })
    }

    const createdRequest = await db.interventionRequest.findUnique({
      where: {
        id: interventionRequest.id
      },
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
        },
        files: {
          select: {
            id: true,
            filename: true,
            originalName: true,
            mimeType: true,
            size: true
          }
        }
      }
    })

    return NextResponse.json(createdRequest, { status: 201 })
  } catch (error) {
    console.error("Erreur lors de la création de la demande:", error)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }
}
"use client"

import { useSession, signOut } from "next-auth/react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Building, Calendar, Kanban, LayoutDashboard, LogOut, Settings, User } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

export function Navbar() {
  const { data: session } = useSession()

  if (!session) {
    return (
      <nav className="border-b">
        <div className="flex h-16 items-center px-4">
          <Link href="/" className="flex items-center space-x-2">
            <Building className="h-6 w-6 text-green-600" />
            <span className="font-bold text-xl">Gestion Interventions</span>
          </Link>
          <div className="ml-auto">
            <Link href="/auth/signin">
              <Button>Se connecter</Button>
            </Link>
          </div>
        </div>
      </nav>
    )
  }

  const getDashboardLink = () => {
    switch (session.user.role) {
      case "ADMIN":
        return "/admin"
      case "CLIENT":
        return "/client"
      case "TECHNICIAN":
        return "/technician"
      case "PLANNER":
        return "/planner"
      default:
        return "/"
    }
  }

  return (
    <nav className="border-b">
      <div className="flex h-16 items-center px-4">
        <Link href="/" className="flex items-center space-x-2">
          <Building className="h-6 w-6 text-green-600" />
          <span className="font-bold text-xl">Gestion Interventions</span>
        </Link>
        
        <div className="ml-8 flex space-x-4">
          <Link href={getDashboardLink()}>
            <Button variant="ghost" size="sm">
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Tableau de bord
            </Button>
          </Link>
          
          {(session.user.role === "PLANNER" || session.user.role === "ADMIN") && (
            <>
              <Link href="/planner/calendar">
                <Button variant="ghost" size="sm">
                  <Calendar className="h-4 w-4 mr-2" />
                  Calendrier
                </Button>
              </Link>
              <Link href="/planner/kanban">
                <Button variant="ghost" size="sm">
                  <Kanban className="h-4 w-4 mr-2" />
                  Kanban
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="ml-auto flex items-center space-x-2">
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={session.user.image || ""} alt={session.user.name || ""} />
                  <AvatarFallback>
                    {session.user.name?.charAt(0) || session.user.email?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{session.user.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {session.user.email}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    Rôle: {session.user.role}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <User className="mr-2 h-4 w-4" />
                <span>Profil</span>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                <span>Paramètres</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut()}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Déconnexion</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  )
}
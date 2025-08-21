# Fonctionnalité : Assignation de Bâtiments aux Clients

## Description
Cette fonctionnalité permet aux administrateurs d'assigner un ou plusieurs bâtiments à un client lors de sa création.

## Comment ça marche

### 1. Accès à la fonctionnalité
- Seuls les administrateurs peuvent créer des utilisateurs et assigner des bâtiments
- Accédez à : `/admin/users/create`

### 2. Processus de création
1. Remplissez les informations de base de l'utilisateur :
   - Nom complet
   - Email
   - Mot de passe
   - Confirmation du mot de passe

2. Sélectionnez le rôle "CLIENT" dans le menu déroulant

3. Une section "Bâtiments assignés" apparaîtra automatiquement avec :
   - Une liste de tous les bâtiments disponibles (non assignés)
   - Des cases à cocher pour sélectionner un ou plusieurs bâtiments
   - Le nom et l'adresse de chaque bâtiment

4. Sélectionnez au moins un bâtiment pour le client

5. Cliquez sur "Créer l'utilisateur"

### 3. Validation
- Si le rôle est "CLIENT", au moins un bâtiment doit être sélectionné
- Si vous changez le rôle après avoir sélectionné des bâtiments, la sélection sera réinitialisée
- Les autres rôles (ADMIN, TECHNICIAN, PLANNER) ne peuvent pas avoir de bâtiments assignés

### 4. Comportement
- Lors de la création du client, les bâtiments sélectionnés sont automatiquement assignés à ce client
- Le champ `clientId` de chaque bâtiment est mis à jour avec l'ID du nouveau client
- Le client pourra voir et gérer uniquement ses bâtiments assignés

## Modifications techniques

### Schéma Prisma
- Le champ `clientId` dans le modèle `Building` est maintenant optionnel (`String?`)
- La relation entre `User` et `Building` permet maintenant les bâtiments sans client

### API Routes
- `/api/users` : Modifiée pour accepter un paramètre `buildingIds` lors de la création
- Validation côté serveur pour s'assurer que les clients ont au moins un bâtiment assigné

### Frontend
- Composant de sélection multiple de bâtiments avec cases à cocher
- Affichage conditionnel basé sur le rôle sélectionné
- Gestion des erreurs et validation en temps réel

## Cas d'utilisation

### Scénario 1 : Création d'un nouveau client
1. L'administrateur sélectionne le rôle "CLIENT"
2. La liste des bâtiments disponibles s'affiche
3. L'administrateur sélectionne 3 bâtiments pour le client
4. Le client est créé avec les 3 bâtiments assignés

### Scénario 2 : Changement de rôle
1. L'administrateur sélectionne d'abord "CLIENT" et choisit des bâtiments
2. L'administrateur change d'avis et sélectionne "TECHNICIAN"
3. La sélection des bâtiments est automatiquement effacée
4. Le technicien est créé sans bâtiments assignés

### Scénario 3 : Tentative de création sans bâtiment
1. L'administrateur sélectionne "CLIENT" mais ne choisit aucun bâtiment
2. Une erreur s'affiche : "Veuillez sélectionner au moins un bâtiment pour le client"
3. Le client n'est pas créé jusqu'à ce qu'au moins un bâtiment soit sélectionné

## Avantages
- **Flexibilité** : Permet d'assigner plusieurs bâtiments à un client en une seule opération
- **Sécurité** : Validation côté client et serveur
- **Expérience utilisateur** : Interface intuitive avec feedback en temps réel
- **Gestion efficace** : Les bâtiments non assignés restent disponibles pour d'autres clients
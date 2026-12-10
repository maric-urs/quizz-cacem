# Team battle : Qui sera le champion — Quiz CACEM

Quiz multijoueur **Vue 3** synchronisé via **Supabase Realtime** (remplace Firebase de la [référence Google Sites](https://sites.google.com/view/teambattlequiseralechampionqui/full-page-embed)). Déployable sur **Vercel**.

## Démarrage local

```bash
cp .env.example .env.local   # puis renseigner Supabase
npm install
npm run dev
```

Variables :

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Parcours

| Rôle | Route |
|------|--------|
| Accueil / joueur | `/` |
| Animateur | `/animateur/CODE` |
| Projection | `/ecran/CODE` |
| Joueur direct | `/jouer/CODE` |

**Barème :** 1 000 pts pour la bonne réponse la plus rapide, puis décroissance jusqu’à **250 pts** pour le dernier correct ; **0** si faux.

## Supabase

Schéma : `quiz_rooms`, `quiz_players`, `quiz_answers` + fonctions RPC (`quiz_create_room`, `quiz_join_room`, `quiz_submit_answer`, `quiz_host_action`).

Migration : `supabase/migrations/` (appliquée sur le projet lié).

## Vercel

1. Importer le dépôt GitHub sur [vercel.com](https://vercel.com).
2. Framework : **Vite**.
3. Ajouter les variables `VITE_SUPABASE_*` pour Production / Preview.
4. Déployer.

```bash
npm run build
```
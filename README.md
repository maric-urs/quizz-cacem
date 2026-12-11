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

**Projet dédié :** [quizz-cacem](https://supabase.com/dashboard/project/irtkkhzpvcamliotkacj) (`irtkkhzpvcamliotkacj`)

Tables : `quiz_rooms`, `quiz_players`, `quiz_answers` · RPC : `quiz_create_room`, `quiz_join_room`, `quiz_submit_answer`, `quiz_host_action` · Realtime activé.

**Export CSV (organisateurs)** : `/export` — code salle + **code export** (par défaut `ENAC2026`, modifiable dans la table `quiz_config` Supabase). Aucun accès au dashboard requis.

## Vercel (en ligne)

**Production :** https://quizz-five-liard.vercel.app  
**GitHub :** https://github.com/maric-urs/quizz-cacem  
Projet Vercel `quizz`, relié au dépôt, variables `VITE_SUPABASE_*` configurées.

```bash
npm run build
```
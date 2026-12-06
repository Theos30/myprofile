# Présidentielle 2027 · version 2 (TCG)

Nouvelle version construite d'après la « Spécification Produit & Technique — TCG Présidentielle 2027 ».
La version 1 (`../presidentielle/`) reste intacte ; la v2 réutilise ses données vérifiées et ses photos.

## Fichiers
- `index.html`, `styles.css`, `app.js` : l'application (Accueil, Collection, Ouverture, Le Grand Débat, Échanges et boutique, Sources).
- `engine.js` : règles du jeu sans interface (boosters par emplacement et garantie au 15e, deck de 12, Grand Débat, échanges, recyclage des maires).
- `logic.ts` : logique de référence de la spécification (sections 5.1 et 5.2), reprise telle quelle.
- `schema.sql` : schéma PostgreSQL / Supabase de la spécification (section 4), repris tel quel.
- `engine.test.js` : tests du moteur. `spec-check.test.mjs` : vérifie que `engine.js` donne les mêmes résultats que `logic.ts`.

## Lancer
Servir le dossier parent (par ex. `python3 -m http.server` à la racine du dépôt) puis ouvrir `/presidentielle-v2/`.

## Tests
```
node presidentielle-v2/engine.test.js
node --experimental-strip-types presidentielle-v2/spec-check.test.mjs
```

## Maquette
Progression stockée dans le navigateur. Les échanges se font avec trois joueurs simulés ; l'or se gagne en jouant ; aucun paiement réel.
Les coups politiques « Sondage choc », « Meeting géant », etc. sont identiques pour tous les camps.

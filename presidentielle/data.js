/*
 * Scrutin — données de la maquette (présidentielle 2027).
 *
 * Règles éditoriales :
 *  - mêmes emplacements pour chaque parti : 1 ultra rare, 1 rare, 2 peu communes, 2 communes ;
 *  - uniquement des faits vérifiables : nom, fonction, territoire. Aucun commentaire, aucune citation ;
 *  - chaque carte porte sa source et un statut de vérification (`checked` : 'source' = lu dans la source,
 *    'a-revoir' = mandat connu avant 2026, à reconfirmer avant publication) ;
 *  - un emplacement sans personne vérifiée reste vide (« À compléter ») plutôt que d'être rempli au hasard ;
 *  - pas de photo ni de logo : un monogramme et la couleur d'usage du parti.
 * Vérification faite le 30 novembre 2026.
 */
window.SCRUTIN = (() => {
  const CHECKED_ON = '30 novembre 2026';

  const RARITY_ORDER = ['commune', 'peu', 'rare', 'ultra'];
  const RARITIES = {
    commune: { label: 'Commune',     mark: '●',   rank: 1, odds: '62 %', desc: 'Maires élus en mars 2026.' },
    peu:     { label: 'Peu commune', mark: '●●',  rank: 2, odds: '28 %', desc: 'Parlementaires et présidents de région.' },
    rare:    { label: 'Rare',        mark: '●●●', rank: 3, odds: '8 %',  desc: 'Deuxième figure nationale du parti.' },
    ultra:   { label: 'Ultra rare',  mark: '★',   rank: 4, odds: '2 %',  desc: 'Tête de parti : chef de file pour 2027.' }
  };
  const SLOTS = ['ultra', 'rare', 'peu', 'peu', 'commune', 'commune'];

  /* Sources consultées (lues le 30/11/2026) */
  const SRC = {
    lcp:      { label: 'LCP, liste des candidats (mise à jour du 23/11/2026)', url: 'https://lcp.fr/actualites/presidentielle-2027-la-liste-des-candidats-declares-et-potentiels-444932' },
    psCand:   { label: 'Public Sénat, décompte des candidats (18/09/2026)', url: 'https://www.publicsenat.fr/actualites/politique/presidentielle-2027-le-dernier-decompte-des-candidats-deja-sur-la-ligne-de-depart' },
    anGroups: { label: 'Assemblée nationale, modifications des groupes en 2026', url: 'https://www2.assemblee-nationale.fr/17/les-groupes-politiques/modifications-a-la-composition-des-groupes/2026' },
    anConf:   { label: 'Assemblée nationale, Conférence des présidents du 15/07/2026', url: 'https://www2.assemblee-nationale.fr/17/la-conference-des-presidents/releve-de-conclusions/reunion-du-mercredi-15-juillet-2026' },
    larcher:  { label: 'Le Club des juristes (06/10/2026)', url: 'https://www.leclubdesjuristes.com/politique/une-sixieme-election-pour-gerard-larcher-17680/' },
    ap:       { label: 'Acteurs publics, résultats du second tour (22/03/2026)', url: 'https://acteurspublics.fr/articles/muncipales-les-resultats-dans-les-plus-grandes-villes-de-france/' },
    mi:       { label: 'Maire-info, second tour des municipales (23/03/2026)', url: 'https://www.maire-info.com/elections-municipales/les-premiers-enseignements-du-second-tour-des-municipales-article-30612' },
    rn1:      { label: 'Public Sénat, premier tour des municipales (16/03/2026)', url: 'https://www.publicsenat.fr/actualites/politique/municipales-2026-la-montee-notable-du-rassemblement-national-des-le-premier-tour' },
    hor:      { label: 'Public Sénat, Horizons après les municipales (23/03/2026)', url: 'https://www.publicsenat.fr/actualites/politique/un-parti-deja-solide-et-bien-implante-malgre-la-perte-de-nice-horizons-consolide-son-assise-dans-les-villes-et-met-le-cap-vers-2027' },
    ren:      { label: 'Public Sénat, Renaissance après le premier tour (15/03/2026)', url: 'https://www.publicsenat.fr/actualites/politique/renaissance-poursuit-son-implantation-territoriale-revendique-gabriel-attal' },
    bes:      { label: 'maCommune.info, résultats du Doubs (22/03/2026)', url: 'https://www.macommune.info/municipales-2026-les-resultats-definitifs-des-sept-communes-ayant-un-deuxieme-tour-dans-le-doubs/' },
    std:      { label: 'AllAfrica, Saint-Denis (16/03/2026)', url: 'https://fr.allafrica.com/stories/202603160717.html' },
    mandat24: { label: 'Mandat obtenu en 2024 ou avant, à reconfirmer', url: '' }
  };

  /* Partis : formations ayant un candidat déclaré ou désigné en novembre 2026 et des élus au Parlement.
     Ordre alphabétique pour l'affichage. Couleurs d'usage, sans logo. */
  const PARTIES = [
    { id: 'eco',  name: 'Les Écologistes',          short: 'Écologistes',    color: '#3f8a4f', ink: '#fff' },
    { id: 'lfi',  name: 'La France insoumise',      short: 'LFI',            color: '#b8384a', ink: '#fff' },
    { id: 'lr',   name: 'Les Républicains',         short: 'LR',             color: '#1f4fa0', ink: '#fff' },
    { id: 'hor',  name: 'Horizons',                 short: 'Horizons',       color: '#1c8fb0', ink: '#fff' },
    { id: 'pcf',  name: 'Parti communiste français', short: 'PCF',           color: '#c8281e', ink: '#fff' },
    { id: 'ps',   name: 'Parti socialiste',         short: 'PS',             color: '#d4447f', ink: '#fff' },
    { id: 'pp',   name: 'Place publique',           short: 'Place publique', color: '#e2725b', ink: '#fff' },
    { id: 'rn',   name: 'Rassemblement national',   short: 'RN',             color: '#1b2a57', ink: '#fff' },
    { id: 'rec',  name: 'Reconquête',               short: 'Reconquête',     color: '#4a3b78', ink: '#fff' },
    { id: 'ren',  name: 'Renaissance',              short: 'Renaissance',    color: '#d99a1e', ink: '#1a1405' }
  ].sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  /* Cartes. role = fonction principale ; place = territoire ; candidate = candidat·e déclaré·e ou désigné·e pour 2027. */
  const P = (party, rarity, name, role, place, src, checked = 'source', extra = {}) => Object.assign({ party, rarity, name, role, place, src, checked }, extra);
  const CARDS = [
    /* Les Écologistes */
    P('eco', 'ultra',   'Marine Tondelier',   'Secrétaire nationale des Écologistes', 'National', 'psCand', 'source', { candidate: 'Candidature soumise au vote des militants le 13 décembre 2026' }),
    P('eco', 'rare',    'Cyrielle Chatelain', 'Députée', 'Isère', 'mandat24', 'a-revoir'),
    P('eco', 'peu',     'Yannick Jadot',      'Sénateur', 'Paris', 'mandat24', 'a-revoir'),
    P('eco', 'peu',     'Marie Toussaint',    'Députée européenne', 'France', 'mandat24', 'a-revoir'),
    P('eco', 'commune', 'Grégory Doucet',     'Maire', 'Lyon', 'ap'),

    /* La France insoumise */
    P('lfi', 'ultra',   'Jean-Luc Mélenchon', 'Fondateur de La France insoumise', 'National', 'psCand', 'source', { candidate: 'Candidat déclaré le 3 mai 2026' }),
    P('lfi', 'rare',    'Mathilde Panot',     'Présidente du groupe LFI à l\'Assemblée nationale', 'Val-de-Marne', 'anConf'),
    P('lfi', 'peu',     'Manuel Bompard',     'Député, coordinateur national de LFI', 'Bouches-du-Rhône', 'mandat24', 'a-revoir'),
    P('lfi', 'peu',     'Manon Aubry',        'Députée européenne', 'France', 'mandat24', 'a-revoir'),
    P('lfi', 'commune', 'David Guiraud',      'Maire', 'Roubaix', 'mi'),
    P('lfi', 'commune', 'Bally Bagayoko',     'Maire', 'Saint-Denis', 'std'),

    /* Les Républicains */
    P('lr', 'ultra',   'Bruno Retailleau',  'Président des Républicains', 'National', 'psCand', 'source', { candidate: 'Désigné candidat par les adhérents le 19 avril 2026' }),
    P('lr', 'rare',    'Gérard Larcher',    'Président du Sénat, réélu le 30 septembre 2026', 'Yvelines', 'larcher'),
    P('lr', 'peu',     'Laurent Wauquiez',  'Président du groupe Droite républicaine à l\'Assemblée nationale', 'Haute-Loire', 'anConf'),
    P('lr', 'peu',     'Xavier Bertrand',   'Président de région', 'Hauts-de-France', 'lcp'),
    P('lr', 'commune', 'Ludovic Fagaut',    'Maire', 'Besançon', 'bes'),
    P('lr', 'commune', 'Julien Bony',       'Maire', 'Clermont-Ferrand', 'ap'),

    /* Horizons */
    P('hor', 'ultra',   'Édouard Philippe',   'Président d\'Horizons, maire du Havre', 'National', 'psCand', 'source', { candidate: 'Candidat déclaré depuis septembre 2024' }),
    P('hor', 'rare',    'Laurent Marcangeli', 'Président du groupe Horizons & Indépendants depuis le 31 mars 2026', 'Corse-du-Sud', 'anGroups'),
    P('hor', 'peu',     'Paul Christophe',    'Député', 'Nord', 'anGroups'),
    P('hor', 'peu',     'Gilles Boyer',       'Député européen', 'France', 'mandat24', 'a-revoir'),
    P('hor', 'commune', 'Christophe Béchu',   'Maire', 'Angers', 'hor'),
    P('hor', 'commune', 'Arnaud Robinet',     'Maire', 'Reims', 'hor'),

    /* Parti communiste français */
    P('pcf', 'ultra', 'Fabien Roussel',  'Secrétaire national du PCF', 'National', 'psCand', 'source', { candidate: 'Candidature validée par les militants le 6 septembre 2026' }),
    P('pcf', 'rare',  'Stéphane Peu',    'Député', 'Seine-Saint-Denis', 'mandat24', 'a-revoir'),
    P('pcf', 'peu',   'Elsa Faucillon',  'Députée', 'Hauts-de-Seine', 'mandat24', 'a-revoir'),
    P('pcf', 'peu',   'Ian Brossat',     'Sénateur', 'Paris', 'mandat24', 'a-revoir'),

    /* Parti socialiste */
    P('ps', 'ultra',   'Olivier Faure',    'Premier secrétaire du Parti socialiste', 'National', 'mandat24', 'a-revoir'),
    P('ps', 'rare',    'Boris Vallaud',    'Président du groupe socialiste à l\'Assemblée nationale', 'Landes', 'mandat24', 'a-revoir'),
    P('ps', 'peu',     'Jérôme Guedj',     'Député', 'Essonne', 'psCand'),
    P('ps', 'peu',     'Carole Delga',     'Présidente de région', 'Occitanie', 'mandat24', 'a-revoir'),
    P('ps', 'commune', 'Emmanuel Grégoire', 'Maire', 'Paris', 'ap'),
    P('ps', 'commune', 'Johanna Rolland',   'Maire', 'Nantes', 'ap'),

    /* Place publique */
    P('pp', 'ultra', 'Raphaël Glucksmann', 'Député européen, cofondateur de Place publique', 'National', 'lcp', 'source', { candidate: 'Vainqueur de la primaire du camp social-démocrate (octobre 2026)' }),
    P('pp', 'rare',  'Aurore Lalucq',      'Députée européenne', 'France', 'mandat24', 'a-revoir'),

    /* Rassemblement national */
    P('rn', 'ultra',   'Marine Le Pen',          'Députée', 'Pas-de-Calais', 'psCand', 'source', { candidate: 'Candidate déclarée le 7 juillet 2026' }),
    P('rn', 'rare',    'Jordan Bardella',        'Président du Rassemblement national, député européen', 'National', 'mandat24', 'a-revoir'),
    P('rn', 'peu',     'Sébastien Chenu',        'Président du groupe RN à l\'Assemblée nationale depuis le 27 octobre 2026', 'Nord', 'anGroups'),
    P('rn', 'peu',     'Jean-Philippe Tanguy',   'Député', 'Somme', 'anConf'),
    P('rn', 'commune', 'Louis Aliot',            'Maire', 'Perpignan', 'rn1'),
    P('rn', 'commune', 'Steeve Briois',          'Maire', 'Hénin-Beaumont', 'rn1'),

    /* Reconquête */
    P('rec', 'ultra', 'Éric Zemmour', 'Président de Reconquête', 'National', 'psCand', 'source', { candidate: 'Candidat déclaré' }),
    P('rec', 'rare',  'Sarah Knafo',  'Députée européenne', 'France', 'psCand'),

    /* Renaissance */
    P('ren', 'ultra',   'Gabriel Attal',      'Secrétaire général de Renaissance', 'National', 'psCand', 'source', { candidate: 'Candidature officialisée le 22 mai 2026' }),
    P('ren', 'rare',    'Yaël Braun-Pivet',   'Présidente de l\'Assemblée nationale', 'Yvelines', 'mandat24', 'a-revoir'),
    P('ren', 'peu',     'Valérie Hayer',      'Députée européenne', 'France', 'mandat24', 'a-revoir'),
    P('ren', 'peu',     'Céline Calvez',      'Députée', 'Hauts-de-Seine', 'anConf'),
    P('ren', 'commune', 'Thomas Cazenave',    'Maire', 'Bordeaux', 'ap'),
    P('ren', 'commune', 'Antoine Armand',     'Maire', 'Annecy', 'mi')
  ];

  /* Numérotation et identifiants ; chaque parti reçoit exactement les 6 emplacements de SLOTS */
  const SLOT_ORDER = { ultra: 0, rare: 1, peu: 2, commune: 4 };
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  PARTIES.forEach((p, pi) => {
    const mine = CARDS.filter(c => c.party === p.id);
    const used = { ultra: 0, rare: 0, peu: 0, commune: 0 };
    p.slots = SLOTS.map(() => null);
    mine.forEach(c => {
      const idx = SLOT_ORDER[c.rarity] + used[c.rarity]++;
      c.id = slug(c.name);
      c.no = pi * SLOTS.length + idx + 1;
      p.slots[idx] = c.id;
    });
    p.missing = p.slots.map((id, i) => id ? null : SLOTS[i]).filter(Boolean);
  });

  return { CHECKED_ON, RARITIES, RARITY_ORDER, SLOTS, SRC, PARTIES, CARDS };
})();

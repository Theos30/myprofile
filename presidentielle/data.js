/*
 * Scrutin — données de la maquette (présidentielle 2027).
 *
 * Règles éditoriales :
 *  - une collection par parti (ordre alphabétique) et une collection « Divers » pour les maires des autres étiquettes ;
 *  - chaque parti a les mêmes emplacements de personnalités : son candidat (en légendaire uniquement), puis
 *    1 ultra rare, 3 rares, 2 peu communes ; s'y ajoutent ses maires (communes, peu communes au-delà de 150 000 habitants) ;
 *  - uniquement des faits vérifiables : nom, fonction, territoire. Seule citation : la déclaration de candidature,
 *    mot pour mot et sourcée, pour chaque candidat ;
 *  - chaque carte porte sa source ;
 *  - un emplacement sans personne vérifiée reste vide (« À compléter ») plutôt que d'être rempli au hasard ;
 *  - pas de logo ; photo seulement si elle est sous licence libre et créditée (PHOTOS), sinon un monogramme.
 * Vérification faite le 30 novembre 2026.
 */
window.SCRUTIN = (() => {
  const CHECKED_ON = '30 novembre 2026';

  const RARITY_ORDER = ['commune', 'peu', 'rare', 'ultra', 'legend'];
  const RARITIES = {
    commune: { label: 'Commune',     rank: 1, weight: 61.5, odds: '61,5 %', desc: 'Maires élus en mars 2026 (villes de plus de 20 000 habitants et chefs-lieux).' },
    peu:     { label: 'Peu commune', rank: 2, weight: 26.5, odds: '26,5 %', desc: 'Parlementaires, cadres de parti et maires des plus grandes villes (plus de 150 000 habitants).' },
    rare:    { label: 'Rare',        rank: 3, weight: 9,    odds: '9 %',    desc: 'Figures nationales autour des candidats.' },
    ultra:   { label: 'Ultra rare',  rank: 4, weight: 2.5,  odds: '2,5 %',  desc: 'Les chefs de file et premières figures de chaque camp (hors candidats).' },
    legend:  { label: 'Légendaire',  rank: 5, weight: 0.5,  odds: '0,5 %',  desc: 'Les candidats déclarés, en version Élysée, avec leur déclaration de candidature.' }
  };
  /* Emplacements de « personnalités » identiques pour chaque parti, en plus du candidat et des maires */
  const FIGURE_SLOTS = ['ultra', 'rare', 'rare', 'rare', 'peu', 'peu'];
  const BIG_CITY = 150000; // au-delà, le maire est une carte peu commune

  const W = t => 'https://fr.wikipedia.org/wiki/' + t;
  const WP = t => ({ label: 'Wikipédia, ' + t.replace(/_/g, ' ').replace(/ \(.*\)$/, ''), url: W(t) });

  /* Sources consultées (lues le 30/11/2026) */
  const SRC = {
    lcp:      { label: 'LCP, liste des candidats (mise à jour du 23/11/2026)', url: 'https://lcp.fr/actualites/presidentielle-2027-la-liste-des-candidats-declares-et-potentiels-444932' },
    psCand:   { label: 'Public Sénat, décompte des candidats (18/09/2026)', url: 'https://www.publicsenat.fr/actualites/politique/presidentielle-2027-le-dernier-decompte-des-candidats-deja-sur-la-ligne-de-depart' },
    anGroups: { label: 'Assemblée nationale, modifications des groupes en 2026', url: 'https://www2.assemblee-nationale.fr/17/les-groupes-politiques/modifications-a-la-composition-des-groupes/2026' },
    anConf:   { label: 'Assemblée nationale, Conférence des présidents du 15/07/2026', url: 'https://www2.assemblee-nationale.fr/17/la-conference-des-presidents/releve-de-conclusions/reunion-du-mercredi-15-juillet-2026' },
    larcher:  { label: 'Le Club des juristes (06/10/2026)', url: 'https://www.leclubdesjuristes.com/politique/une-sixieme-election-pour-gerard-larcher-17680/' },
    rn1:      { label: 'Public Sénat, premier tour des municipales (16/03/2026)', url: 'https://www.publicsenat.fr/actualites/politique/municipales-2026-la-montee-notable-du-rassemblement-national-des-le-premier-tour' },
    pEco: WP('Les_Écologistes'), pLfi: WP('La_France_insoumise'), pLr: WP('Les_Républicains'), pHor: WP('Horizons_(parti_politique)'),
    pPcf: WP('Parti_communiste_français'), pPs: WP('Parti_socialiste_(France)'), pPp: WP('Place_publique_(parti_politique)'),
    pRn: WP('Rassemblement_national'), pRec: WP('Reconquête_(parti_politique)'), pRen: WP('Renaissance_(parti)')
  };

  /* Partis : formations ayant un candidat déclaré ou désigné en novembre 2026 et des élus au Parlement.
     Ordre alphabétique pour l'affichage ; « Divers » regroupe à la fin les maires des autres étiquettes. Couleurs d'usage, sans logo. */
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
  PARTIES.push({ id: 'div', name: 'Divers et autres étiquettes', short: 'Divers', color: '#6b7280', ink: '#fff', misc: true });

  /* Déclarations de candidature : même type de citation pour chaque candidat, mot pour mot, avec la source. */
  const Q = (text, label, url) => ({ text, label, url });
  const QUOTES = {
    'marine-tondelier':   Q('Cette interview est ma déclaration officielle de candidature à l\'élection présidentielle.', 'Brut, 2026', 'https://www.brut.media/fr/articles/france/politique/marine-tondelier-la-patronne-des-ecologistes-officiellement-candidate-a-la-presidentielle-de-2027'),
    'jean-luc-melenchon': Q('Oui, je suis candidat.', 'TF1, 20 Heures du 03/05/2026, cité par LCP', 'https://lcp.fr/actualites/presidentielle-jean-luc-melenchon-officialise-sa-candidature-pour-2027-435851'),
    'bruno-retailleau':   Q('J\'ai pris la décision d\'être candidat à l\'élection présidentielle, car je refuse de laisser notre pays dans l\'état où il se trouve aujourd\'hui.', 'Déclaration de candidature, 12/02/2026', 'https://republicains.fr/actualites/2026/02/12/je-suis-candidat-a-lelection-presidentielle/'),
    'edouard-philippe':   Q('Je serai candidat à la prochaine élection présidentielle.', 'Entretien au Point, 03/09/2024, cité par France 3', 'https://france3-regions.franceinfo.fr/normandie/seine-maritime/havre/je-serai-candidat-a-la-prochaine-election-presidentielle-edouard-philippe-l-ancien-premier-ministre-et-maire-du-havre-officialise-sa-candidature-3026366.html'),
    'fabien-roussel':     Q('C\'est un choix largement réfléchi et largement soutenu, à 72 % dans mon parti, (…) avec un programme et un projet de rupture.', 'TF1, 20 Heures du 06/09/2026, dépêche AFP reprise par l\'AIP', 'https://www.aip.ci/cote-divoire-aip-inter-le-communiste-fabien-roussel-officialise-sa-candidature-a-la-presidentielle-de-2027-en-france/'),
    'raphael-glucksmann': Q('Oui, je suis candidat à l\'élection présidentielle, je ne prends pas cette décision à la légère.', 'Annonce de candidature, cité par LCP', 'https://lcp.fr/actualites/presidentielle-2027-raphael-glucksmann-officialise-sa-candidature-et-participera-a-la'),
    'marine-le-pen':      Q('Je suis candidate à l\'élection présidentielle.', 'TF1, 07/07/2026, cité par Euronews', 'https://fr.euronews.com/my-europe/2026/07/07/je-suis-candidate-a-lelection-presidentielle-annonce-marine-le-pen-sur-tf1'),
    'eric-zemmour':       Q('Je serai candidat à l\'élection présidentielle.', 'Annonce du 10/11/2026, citée par LCP', 'https://lcp.fr/actualites/presidentielle-2027-eric-zemmour-officialise-sa-candidature-441871'),
    'gabriel-attal':      Q('C\'est parce que j\'aime profondément la France, que j\'aime profondément les Français […] que j\'ai décidé d\'être candidat à la présidence de la République.', 'Mur-de-Barrez, 22/05/2026, cité par Public Sénat', 'https://www.publicsenat.fr/actualites/politique/presidentielle-2027-gabriel-attal-officialise-sa-candidature-en-aveyron')
  };

  /* Personnalités. role = fonction principale ; place = territoire ; candidate = candidat·e déclaré·e ou désigné·e pour 2027.
     src = clé de SRC ou objet { label, url }. Les fonctions viennent des fiches Wikipédia du parti ou de la personne (infobox), lues le 30/11/2026. */
  const P = (party, rarity, name, role, place, src, checked = 'source', extra = {}) => Object.assign({ party, rarity, name, role, place, src, checked }, extra);
  const FIGURES = [
    /* Les Écologistes */
    P('eco', 'ultra', 'Marine Tondelier',   'Secrétaire nationale des Écologistes', 'National', 'psCand', 'source', { candidate: 'Candidature soumise au vote des militants le 13 décembre 2026' }),
    P('eco', 'ultra', 'Yannick Jadot',      'Sénateur', 'Paris', WP('Yannick_Jadot')),
    P('eco', 'rare',  'Cyrielle Chatelain', 'Présidente du groupe Écologiste et social à l\'Assemblée nationale', 'Isère', WP('Cyrielle_Chatelain')),
    P('eco', 'rare',  'Sandrine Rousseau',  'Députée', 'Paris', WP('Sandrine_Rousseau')),
    P('eco', 'rare',  'Aminata Niakaté',    'Porte-parole des Écologistes, adjointe au maire de Paris', 'Paris', WP('Aminata_Niakaté')),
    P('eco', 'peu',   'Marie Toussaint',    'Députée européenne, vice-présidente du groupe des Verts/ALE', 'France', WP('Marie_Toussaint')),
    P('eco', 'peu',   'Amine Kessaci',      'Porte-parole des Écologistes', 'National', 'pEco'),

    /* La France insoumise */
    P('lfi', 'ultra', 'Jean-Luc Mélenchon', 'Fondateur de La France insoumise', 'National', 'psCand', 'source', { candidate: 'Candidat déclaré le 3 mai 2026' }),
    P('lfi', 'ultra', 'Manuel Bompard',     'Coordinateur de La France insoumise, député', 'Bouches-du-Rhône', WP('Manuel_Bompard')),
    P('lfi', 'rare',  'Mathilde Panot',     'Présidente du groupe LFI à l\'Assemblée nationale', 'Val-de-Marne', 'anConf'),
    P('lfi', 'rare',  'Manon Aubry',        'Coprésidente du groupe de la Gauche au Parlement européen', 'France', WP('Manon_Aubry')),
    P('lfi', 'rare',  'Éric Coquerel',      'Président de la commission des Finances de l\'Assemblée nationale', 'Seine-Saint-Denis', WP('Éric_Coquerel')),
    P('lfi', 'peu',   'Clémence Guetté',    'Vice-présidente de l\'Assemblée nationale', 'Val-de-Marne', WP('Clémence_Guetté')),
    P('lfi', 'peu',   'Aurélie Trouvé',     'Députée', 'Seine-Saint-Denis', WP('Aurélie_Trouvé')),

    /* Les Républicains */
    P('lr', 'ultra', 'Bruno Retailleau',        'Président des Républicains', 'National', 'psCand', 'source', { candidate: 'Désigné candidat par les adhérents le 19 avril 2026' }),
    P('lr', 'ultra', 'Gérard Larcher',          'Président du Sénat, réélu le 30 septembre 2026', 'Yvelines', 'larcher'),
    P('lr', 'rare',  'Laurent Wauquiez',        'Président du groupe Droite républicaine à l\'Assemblée nationale', 'Haute-Loire', 'anConf'),
    P('lr', 'rare',  'Xavier Bertrand',         'Président de la région Hauts-de-France', 'Hauts-de-France', 'lcp'),
    P('lr', 'rare',  'François-Xavier Bellamy', 'Vice-président délégué des Républicains, député européen', 'France', 'pLr'),
    P('lr', 'peu',   'Othman Nasrou',           'Secrétaire général des Républicains', 'Île-de-France', 'pLr'),
    P('lr', 'peu',   'Agnès Evren',             'Sénatrice, porte-parole des Républicains', 'Paris', 'pLr'),

    /* Horizons */
    P('hor', 'ultra', 'Édouard Philippe',    'Président d\'Horizons, maire du Havre', 'National', 'psCand', 'source', { candidate: 'Candidat déclaré depuis septembre 2024' }),
    P('hor', 'ultra', 'Christophe Béchu',    'Secrétaire général d\'Horizons, maire d\'Angers', 'Maine-et-Loire', 'pHor'),
    P('hor', 'rare',  'Laurent Marcangeli',  'Président du groupe Horizons & Indépendants depuis le 31 mars 2026', 'Corse-du-Sud', 'anGroups'),
    P('hor', 'rare',  'Gilles Boyer',        'Délégué général d\'Horizons, député européen', 'France', 'pHor'),
    P('hor', 'rare',  'Christian Estrosi',   'Président du Conseil national d\'Horizons', 'Alpes-Maritimes', 'pHor'),
    P('hor', 'peu',   'Paul Christophe',     'Député', 'Nord', 'anGroups'),
    P('hor', 'peu',   'Frédéric Valletoux',  'Président de la commission des Affaires sociales de l\'Assemblée nationale', 'Seine-et-Marne', WP('Frédéric_Valletoux')),

    /* Parti communiste français */
    P('pcf', 'ultra', 'Fabien Roussel',       'Secrétaire national du PCF', 'National', 'psCand', 'source', { candidate: 'Candidature validée par les militants le 6 septembre 2026' }),
    P('pcf', 'ultra', 'Ian Brossat',          'Sénateur, porte-parole du PCF', 'Paris', WP('Ian_Brossat')),
    P('pcf', 'rare',  'Stéphane Peu',         'Président du groupe GDR à l\'Assemblée nationale', 'Seine-Saint-Denis', WP('Stéphane_Peu')),
    P('pcf', 'rare',  'Cécile Cukierman',     'Présidente du groupe communiste au Sénat, porte-parole du PCF', 'Loire', WP('Cécile_Cukierman')),
    P('pcf', 'rare',  'Léon Deffontaines',    'Porte-parole du PCF', 'National', 'pPcf'),
    P('pcf', 'peu',   'Elsa Faucillon',       'Députée', 'Hauts-de-Seine', WP('Elsa_Faucillon')),
    P('pcf', 'peu',   'Cathy Apourceau-Poly', 'Sénatrice, porte-parole du PCF', 'Pas-de-Calais', WP('Cathy_Apourceau-Poly')),

    /* Parti socialiste (pas de candidat propre : le PS a participé à la primaire remportée par Raphaël Glucksmann) */
    P('ps', 'ultra', 'Olivier Faure',     'Premier secrétaire du Parti socialiste, député', 'Seine-et-Marne', WP('Olivier_Faure_(homme_politique)')),
    P('ps', 'ultra', 'Johanna Rolland',   'Première secrétaire déléguée du PS, maire de Nantes', 'Loire-Atlantique', 'pPs'),
    P('ps', 'rare',  'Boris Vallaud',     'Président du groupe socialiste à l\'Assemblée nationale', 'Landes', WP('Boris_Vallaud')),
    P('ps', 'rare',  'Carole Delga',      'Présidente de la région Occitanie', 'Occitanie', WP('Carole_Delga')),
    P('ps', 'rare',  'Pierre Jouvet',     'Secrétaire général du Parti socialiste', 'National', 'pPs'),
    P('ps', 'peu',   'Jérôme Guedj',      'Député', 'Essonne', 'psCand'),
    P('ps', 'peu',   'Arthur Delaporte',  'Député, porte-parole du PS', 'Calvados', 'pPs'),

    /* Place publique */
    P('pp', 'ultra', 'Raphaël Glucksmann', 'Député européen, coprésident de Place publique', 'National', 'lcp', 'source', { candidate: 'Vainqueur de la primaire du camp social-démocrate (octobre 2026)' }),
    P('pp', 'ultra', 'Aurore Lalucq',      'Coprésidente de Place publique, députée européenne', 'France', WP('Aurore_Lalucq')),
    P('pp', 'rare',  'Aurélien Rousseau',  'Député, membre de la commission politique de Place publique', 'Yvelines', 'pPp'),
    P('pp', 'rare',  'Sacha Houlié',       'Député, membre de Place publique depuis juin 2025', 'Vienne', 'pPp'),
    P('pp', 'rare',  'Aurélie Filippetti', 'Ancienne ministre de la Culture, membre de Place publique depuis octobre 2025', 'National', 'pPp'),
    P('pp', 'peu',   'Bernard Jomier',     'Sénateur, membre de Place publique depuis juillet 2024', 'Paris', 'pPp'),
    P('pp', 'peu',   'Thomas Pellerin-Carlin', 'Député européen élu sur la liste PS-Place publique', 'France', 'pPp'),
    P('pp', 'peu',   'Grégory Blanc',      'Sénateur, membre de Place publique depuis octobre 2025', 'Maine-et-Loire', 'pPp'),

    /* Rassemblement national */
    P('rn', 'ultra', 'Marine Le Pen',        'Députée', 'Pas-de-Calais', 'psCand', 'source', { candidate: 'Candidate déclarée le 7 juillet 2026' }),
    P('rn', 'ultra', 'Jordan Bardella',      'Président du Rassemblement national, député européen', 'National', WP('Jordan_Bardella')),
    P('rn', 'rare',  'Louis Aliot',          'Premier vice-président du RN, maire de Perpignan', 'Pyrénées-Orientales', 'pRn'),
    P('rn', 'rare',  'Sébastien Chenu',      'Président du groupe RN à l\'Assemblée nationale depuis le 27 octobre 2026', 'Nord', 'anGroups'),
    P('rn', 'rare',  'Edwige Diaz',          'Sénatrice, vice-présidente du RN', 'Gironde', WP('Edwige_Diaz')),
    P('rn', 'peu',   'Jean-Philippe Tanguy', 'Député', 'Somme', 'anConf'),
    P('rn', 'peu',   'Hélène Laporte',       'Vice-présidente de l\'Assemblée nationale et du RN', 'Lot-et-Garonne', WP('Hélène_Laporte')),
    P('rn', 'commune', 'Steeve Briois',      'Maire', 'Hénin-Beaumont', 'rn1'),

    /* Reconquête */
    P('rec', 'ultra', 'Éric Zemmour', 'Président de Reconquête', 'National', 'psCand', 'source', { candidate: 'Candidat déclaré le 10 novembre 2026' }),
    P('rec', 'ultra', 'Sarah Knafo',  'Secrétaire générale de Reconquête, députée européenne', 'France', 'pRec'),

    /* Renaissance */
    P('ren', 'ultra', 'Gabriel Attal',            'Secrétaire général de Renaissance', 'National', 'psCand', 'source', { candidate: 'Candidature officialisée le 22 mai 2026' }),
    P('ren', 'ultra', 'Yaël Braun-Pivet',         'Présidente de l\'Assemblée nationale', 'Yvelines', WP('Yaël_Braun-Pivet')),
    P('ren', 'rare',  'Valérie Hayer',            'Présidente du groupe Renew Europe au Parlement européen', 'France', WP('Valérie_Hayer')),
    P('ren', 'rare',  'Élisabeth Borne',          'Députée, ancienne Première ministre', 'Calvados', WP('Élisabeth_Borne')),
    P('ren', 'rare',  'Pieyre-Alexandre Anglade', 'Député, secrétaire général délégué de Renaissance', 'Français de l\'étranger', 'pRen'),
    P('ren', 'peu',   'Céline Calvez',            'Députée', 'Hauts-de-Seine', 'anConf'),
    P('ren', 'peu',   'Guillaume Kasbarian',      'Député', 'Eure-et-Loir', WP('Guillaume_Kasbarian'))
  ];

  /* Biographies : lieu de naissance, formation et mandats antérieurs uniquement (pas d'affaires judiciaires ni d'opinions).
     Source : Wikipédia en français, lue le 30/11/2026 (certaines pages ne couvrent pas encore 2026). */
  const BIOS = {
    'marine-tondelier':   { born: 'Bois-Bernard (Pas-de-Calais)', items: ['Diplômée de Sciences Po Lille ; déléguée générale d\'Atmo France de 2017 à 2022.', 'Conseillère municipale d\'Hénin-Beaumont depuis 2014, conseillère régionale des Hauts-de-France depuis 2021 ; secrétaire nationale depuis décembre 2022.'], src: W('Marine_Tondelier') },
    'cyrielle-chatelain': { born: 'Montbéliard (Doubs)', items: ['Licences de philosophie et de science politique ; collaboratrice parlementaire, puis conseillère dans les cabinets des métropoles de Grenoble et de Lyon.', 'Députée de la 2e circonscription de l\'Isère depuis 2022, présidente du groupe Écologiste et social.'], src: W('Cyrielle_Chatelain') },
    'yannick-jadot':      { born: 'Clacy-et-Thierret (Aisne), en 1967', items: ['Économiste de formation (Paris-Dauphine) ; directeur des campagnes de Greenpeace France de 2002 à 2008.', 'Député européen de 2009 à 2023 ; sénateur de Paris depuis 2023.'], src: W('Yannick_Jadot') },
    'marie-toussaint':    { born: 'Lille, en 1987', items: ['Juriste en droit international de l\'environnement ; cofondatrice de l\'association Notre affaire à tous (2015).', 'Députée européenne depuis 2019, réélue en 2024.'], src: W('Marie_Toussaint') },
    'gregory-doucet':     { born: 'Paris, en 1973', items: ['Diplômé de l\'ESC Rouen ; carrière dans l\'humanitaire (Asie, puis Handicap International à partir de 2009).', 'Maire de Lyon depuis 2020, réélu en mars 2026.'], src: W('Grégory_Doucet') },
    'jean-luc-melenchon': { born: 'Tanger (Maroc)', items: ['Professeur de lettres modernes à partir de 1976.', 'Sénateur à partir de 1986, ministre délégué à l\'Enseignement professionnel (2000-2002), député européen (2009-2017), député des Bouches-du-Rhône (2017-2022).'], src: W('Jean-Luc_Mélenchon') },
    'mathilde-panot':     { born: 'Tours', items: ['Diplômée de Sciences Po Paris (relations internationales) ; travaille dans l\'association VoisinMalin jusqu\'en 2016.', 'Députée du Val-de-Marne depuis 2017 ; présidente du groupe LFI depuis octobre 2021.'], src: W('Mathilde_Panot') },
    'manuel-bompard':     { born: 'Firminy (Loire)', items: ['Ingénieur (Ensimag), docteur en mathématiques appliquées (2011).', 'Député européen élu en 2019 ; député des Bouches-du-Rhône depuis 2022, réélu en 2024.'], src: W('Manuel_Bompard') },
    'manon-aubry':        { born: 'Fréjus (Var)', items: ['Diplômée de Sciences Po Paris ; a travaillé pour Médecins du monde puis Oxfam France.', 'Députée européenne depuis 2019, coprésidente du groupe de la Gauche au Parlement européen.'], src: W('Manon_Aubry') },
    'david-guiraud':      { born: 'Paris', items: ['Études d\'histoire et de science politique ; collaborateur parlementaire à partir de 2017.', 'Député de la 8e circonscription du Nord (2022-2026) ; élu maire de Roubaix en mars 2026.'], src: W('David_Guiraud_(homme_politique)') },
    'bruno-retailleau':   { born: 'Cholet (Maine-et-Loire)', items: ['Diplômé de Sciences Po Paris ; dirige une radio locale puis une école de communication (1987-1994).', 'Sénateur de la Vendée (2004-2024), président des Pays de la Loire (2015-2017), ministre de l\'Intérieur (2024-2025).'], src: W('Bruno_Retailleau') },
    'gerard-larcher':     { born: 'Flers (Orne)', items: ['Docteur vétérinaire, spécialiste des chevaux.', 'Maire de Rambouillet élu en 1983, sénateur des Yvelines depuis 1986, ministre délégué au Travail puis à l\'Emploi (2004-2007).'], src: W('Gérard_Larcher') },
    'laurent-wauquiez':   { born: 'Lyon', items: ['Normalien, agrégé d\'histoire, sorti major de l\'ENA (2001) ; membre du Conseil d\'État.', 'Plusieurs fois ministre (2007-2012), maire du Puy-en-Velay (2008-2016), président d\'Auvergne-Rhône-Alpes (2016-2024).'], src: W('Laurent_Wauquiez') },
    'xavier-bertrand':    { born: 'Châlons-sur-Marne (Marne)', items: ['Juriste de formation ; agent général d\'assurances de 1992 à 2004.', 'Député de l\'Aisne à partir de 2002, ministre de la Santé puis du Travail, maire de Saint-Quentin (2010-2016) ; président de région depuis 2016.'], src: W('Xavier_Bertrand') },
    'edouard-philippe':   { born: 'Rouen', items: ['Diplômé de Sciences Po et de l\'ENA ; membre du Conseil d\'État, puis avocat et cadre d\'Areva.', 'Maire du Havre depuis 2010 (avec une interruption), Premier ministre de 2017 à 2020 ; fonde Horizons en 2021.'], src: W('Édouard_Philippe') },
    'laurent-marcangeli': { born: 'Ajaccio (Corse-du-Sud)', items: ['Avocat de formation.', 'Maire d\'Ajaccio (2014-2022), député de la Corse-du-Sud, ministre de la Fonction publique dans le gouvernement Bayrou.'], src: W('Laurent_Marcangeli') },
    'paul-christophe':    { born: 'Les Sables-d\'Olonne (Vendée)', items: ['Entré au Trésor public en 1991, puis directeur général des services de Téteghem.', 'Maire de Zuydcoote, député du Nord depuis 2017, ministre des Solidarités dans le gouvernement Barnier (2024).'], src: W('Paul_Christophe_(homme_politique)') },
    'gilles-boyer':       { born: 'Paris', items: ['Juriste ; directeur de cabinet d\'Alain Juppé à la mairie de Bordeaux.', 'Conseiller spécial du Premier ministre (2017-2019) ; député européen depuis 2019.'], src: W('Gilles_Boyer') },
    'christophe-bechu':   { born: 'Angers', items: ['Diplômé de Sciences Po Paris ; enseignant en finances publiques.', 'Président du conseil général de Maine-et-Loire (2004-2014), sénateur (2011-2017), maire d\'Angers depuis 2014 (avec une interruption).'], src: W('Christophe_Béchu') },
    'arnaud-robinet':     { born: 'Reims', items: ['Docteur en biochimie ; maître de conférences et praticien hospitalier en pharmacologie.', 'Député de la Marne (2008-2017), maire de Reims depuis 2014, président de la Fédération hospitalière de France.'], src: W('Arnaud_Robinet') },
    'fabien-roussel':     { born: 'Béthune (Pas-de-Calais)', items: ['Journaliste à L\'Humanité à partir de 1989, puis collaborateur parlementaire.', 'Député du Nord (2017-2024) ; maire de Saint-Amand-les-Eaux depuis janvier 2025 ; secrétaire national du PCF depuis 2018.'], src: W('Fabien_Roussel') },
    'stephane-peu':       { born: 'Pau (Pyrénées-Atlantiques)', items: ['Élu au conseil municipal de Saint-Denis en 1995, adjoint chargé de l\'urbanisme.', 'Député de la Seine-Saint-Denis depuis 2017, réélu en 2022 et 2024.'], src: W('Stéphane_Peu') },
    'elsa-faucillon':     { born: 'Amiens (Somme)', items: ['Études d\'histoire de l\'art à Paris 1 ; chargée de communication au PCF.', 'Conseillère municipale de Gennevilliers (2014) ; députée des Hauts-de-Seine depuis 2017.'], src: W('Elsa_Faucillon') },
    'ian-brossat':        { born: 'Fontenay-aux-Roses (Hauts-de-Seine)', items: ['Normalien, agrégé de lettres modernes ; enseignant.', 'Adjoint à la maire de Paris chargé du logement (2014-2023) ; sénateur de Paris depuis 2023.'], src: W('Ian_Brossat') },
    'olivier-faure':      { born: 'La Tronche (Isère), en 1968', items: ['Études de droit et de science politique ; conseiller de ministres et de dirigeants socialistes (1991-2007).', 'Député de Seine-et-Marne depuis 2012 ; premier secrétaire du PS depuis 2018.'], src: W('Olivier_Faure_(homme_politique)') },
    'boris-vallaud':      { born: 'Beyrouth (Liban)', items: ['Diplômé de Sciences Po et de l\'ENA ; corps préfectoral.', 'Secrétaire général adjoint de l\'Élysée (2014-2016) ; député des Landes depuis 2017.'], src: W('Boris_Vallaud') },
    'jerome-guedj':       { born: 'Pantin (Seine-Saint-Denis)', items: ['Diplômé de Sciences Po et de l\'ENA ; inspecteur des affaires sociales.', 'Président du conseil général de l\'Essonne (2011-2015) ; député de l\'Essonne (2012-2014, puis depuis 2022).'], src: W('Jérôme_Guedj') },
    'carole-delga':       { born: 'Toulouse', items: ['Fonctionnaire territoriale (concours d\'attachée en 1994).', 'Maire de Martres-Tolosane (2008-2014), députée (2012-2014), secrétaire d\'État (2014-2015) ; présidente de l\'Occitanie depuis 2016.'], src: W('Carole_Delga') },
    'emmanuel-gregoire':  { born: 'Les Lilas (Seine-Saint-Denis)', items: ['Diplômé de Sciences Po Bordeaux ; consultant de 2008 à 2016.', 'Premier adjoint à la maire de Paris (2018-2024), député de Paris (2024) ; élu maire de Paris en mars 2026.'], src: W('Emmanuel_Grégoire') },
    'johanna-rolland':    { born: 'Nantes', items: ['Diplômée de Sciences Po Lille ; attachée territoriale.', 'Maire de Nantes depuis 2014, réélue en 2020 et en 2026 ; présidente de Nantes Métropole.'], src: W('Johanna_Rolland') },
    'raphael-glucksmann': { born: 'Boulogne-Billancourt (Hauts-de-Seine)', items: ['Diplômé de Sciences Po ; réalisateur de documentaires, puis conseiller du président géorgien (2009-2012).', 'Fonde Place publique en 2018 ; député européen depuis 2019.'], src: W('Raphaël_Glucksmann') },
    'aurore-lalucq':      { born: 'Longjumeau (Essonne)', items: ['Économiste ; cofondatrice de l\'Institut Veblen.', 'Députée européenne depuis 2019 ; présidente de la commission des affaires économiques et monétaires depuis 2024.'], src: W('Aurore_Lalucq') },
    'marine-le-pen':      { born: 'Neuilly-sur-Seine (Hauts-de-Seine)', items: ['Avocate au barreau de Paris (1992), puis juriste au Front national.', 'Députée européenne (2004-2017), présidente du FN puis du RN (2011-2021) ; députée du Pas-de-Calais depuis 2017.'], src: W('Marine_Le_Pen') },
    'jordan-bardella':    { born: 'Drancy (Seine-Saint-Denis)', items: ['Études de géographie ; assistant parlementaire à partir de 2015.', 'Conseiller régional d\'Île-de-France (2015) ; député européen depuis 2019 ; président du RN.'], src: W('Jordan_Bardella') },
    'sebastien-chenu':    { born: 'Beauvais (Oise)', items: ['Directeur de cabinet d\'élus et de ministres, puis fondateur d\'une agence de conseil (2013).', 'Député du Nord depuis 2017, vice-président de l\'Assemblée nationale (2022-2024).'], src: W('Sébastien_Chenu') },
    'jean-philippe-tanguy': { born: 'Boulogne-sur-Mer (Pas-de-Calais)', items: ['Diplômé de l\'ESSEC et de Sciences Po ; assistant parlementaire (2012-2020).', 'Conseiller régional des Hauts-de-France (2021) ; député de la Somme depuis 2022.'], src: W('Jean-Philippe_Tanguy') },
    'louis-aliot':        { born: 'Toulouse', items: ['Docteur en droit public, enseignant en droit constitutionnel, puis avocat.', 'Député européen (2014-2017), député des Pyrénées-Orientales (2017-2020) ; maire de Perpignan depuis 2020, réélu en 2026.'], src: W('Louis_Aliot') },
    'steeve-briois':      { born: 'Seclin (Nord)', items: ['Titulaire d\'un BTS ; commence sa vie professionnelle dans la vente.', 'Conseiller régional (1998-2015), député européen (2014-2019) ; maire d\'Hénin-Beaumont depuis 2014, réélu en 2026.'], src: W('Steeve_Briois') },
    'eric-zemmour':       { born: 'Montreuil (Seine-Saint-Denis)', items: ['Diplômé de Sciences Po Paris (1979).', 'Journaliste au Quotidien de Paris puis au Figaro ; fonde Reconquête et se présente à la présidentielle de 2022.'], src: W('Éric_Zemmour') },
    'sarah-knafo':        { born: 'Les Pavillons-sous-Bois (Seine-Saint-Denis)', items: ['Diplômée de Sciences Po et de l\'ENA ; magistrate à la Cour des comptes.', 'Députée européenne depuis 2024.'], src: W('Sarah_Knafo') },
    'gabriel-attal':      { born: 'Clamart (Hauts-de-Seine)', items: ['Diplômé de Sciences Po Paris ; au cabinet de la ministre de la Santé (2012-2017).', 'Plusieurs fois ministre, Premier ministre en 2024 ; député des Hauts-de-Seine.'], src: W('Gabriel_Attal') },
    'yael-braun-pivet':   { born: 'Nancy (Meurthe-et-Moselle)', items: ['Avocate en droit pénal jusqu\'en 2003.', 'Députée des Yvelines depuis 2017, présidente de la commission des Lois (2017-2022), ministre des Outre-mer (2022) ; présidente de l\'Assemblée depuis 2022.'], src: W('Yaël_Braun-Pivet') },
    'valerie-hayer':      { born: 'Château-Gontier (Mayenne)', items: ['Master de droit public ; collaboratrice parlementaire.', 'Conseillère départementale de la Mayenne (2015-2021) ; députée européenne depuis 2019, présidente du groupe Renew Europe depuis 2024.'], src: W('Valérie_Hayer') },
    'celine-calvez':      { born: 'Rennes', items: ['Diplômée du CELSA ; carrière dans la communication et l\'événementiel.', 'Députée des Hauts-de-Seine depuis 2017, réélue en 2024.'], src: W('Céline_Calvez') },
    'thomas-cazenave':    { born: 'Bordeaux', items: ['Diplômé de l\'ENS Paris-Saclay, de Sciences Po et de l\'ENA ; inspecteur des finances, directeur général adjoint de Pôle emploi.', 'Député de la Gironde (2022), ministre des Comptes publics (2023-2024) ; élu maire de Bordeaux en mars 2026.'], src: W('Thomas_Cazenave') },
    'antoine-armand':     { born: 'Paris', items: ['Normalien, diplômé de l\'ENA ; inspecteur des finances.', 'Député de la Haute-Savoie (2022), ministre de l\'Économie (2024) ; élu maire d\'Annecy en mars 2026.'], src: W('Antoine_Armand') }
  };

  /* Programmes 2027 : 3 mesures par candidat, formulées au plus près de la source, sans commentaire.
     primary = document du candidat ou de son parti, ou dépêche de presse ; sinon comparateur (source secondaire). Relevé le 30/11/2026. */
  const E27 = 'https://elysee2027.org/programmes/', EU = 'https://www.euodia.fr/blog/presidentielle-2027-quels-sont-les-programmes-economiques-des-candidats-declares/',
    SAP = 'https://sapere.page/presidentielle-2027-synthese-des-programmes/', P27 = 'https://programmes-2027.fr/positions/';
  const M = (text, label, url, primary = true) => ({ text, label, url, primary });
  const PROGRAMMES = {
    'marine-le-pen': [
      M('Plan logement en trois volets : construire, valoriser le parc existant, faciliter l\'accès à la propriété.', 'Lettre ouverte aux professionnels de l\'immobilier, 21/09/2026', 'https://rassemblementnational.fr/lettre-ouverte/lettre-ouverte-de-marine-le-pen-aux-professionnels-de-limmobilier'),
      M('Abroger la loi de 2017 qui interdit les nouveaux permis de recherche d\'hydrocarbures.', 'Associated Press, discours d\'Orléans, 25/10/2026', 'https://apnews.com/article/france-marine-le-pen-emmanuel-macron-f7be845d572b9cf21acdf269ec90eae1'),
      M('Ramener la TVA sur l\'énergie de 20 % à 5,5 %.', 'Contre-budget du RN (06/10/2026), cité par Euodia', EU, false)
    ],
    'gabriel-attal': [
      M('150 milliards d\'euros d\'économies, dont 20 milliards dès l\'élection.', 'Site de campagne, 11/10/2026', 'https://attalpresident.fr/actualites/gabriel-attal-presente-ses-mesures-pour-la-jeunesse-et-l-avenir-de-la-france'),
      M('Construire 14 nouveaux réacteurs nucléaires.', 'Site de campagne, 11/10/2026', 'https://attalpresident.fr/actualites/gabriel-attal-presente-ses-mesures-pour-la-jeunesse-et-l-avenir-de-la-france'),
      M('Un mois d\'engagement civique obligatoire avant 25 ans.', 'Site de campagne, 11/10/2026', 'https://attalpresident.fr/actualites/gabriel-attal-presente-ses-mesures-pour-la-jeunesse-et-l-avenir-de-la-france')
    ],
    'edouard-philippe': [
      M('Baisser de 50 milliards les impôts de production, en supprimant 50 milliards d\'aides publiques jugées inefficaces.', 'Site de campagne, 27/09/2026', 'https://www.edouardphilippe.fr/priorites/pour-une-france-plus-prospere'),
      M('Soutien scolaire universel et gratuit ; moins d\'élèves par classe en maternelle et en primaire.', 'Site de campagne, 23/10/2026', 'https://www.edouardphilippe.fr/questions-reponses/ecoles'),
      M('Créer 100 territoires de souveraineté alimentaire.', 'Site de campagne, 27/09/2026', 'https://www.edouardphilippe.fr/priorites/pour-une-france-plus-prospere')
    ],
    'bruno-retailleau': [
      M('Soumettre à référendum des textes pour réduire l\'immigration.', 'Déclaration de candidature, 12/02/2026', 'https://republicains.fr/actualites/2026/02/12/je-suis-candidat-a-lelection-presidentielle/'),
      M('Un revenu familial qui remplace douze aides aux parents, avec un soutien accru au troisième enfant.', 'Propositions des Républicains, 25/10/2026', 'https://republicains.fr/nos-propositions/'),
      M('Retraites : âge d\'équilibre à 65 ans, départ possible dès 63 ans avec décote.', 'Euodia, 23/11/2026', EU, false)
    ],
    'eric-zemmour': [
      M('Supprimer la CSG sur les revenus d\'activité.', 'Euodia, 23/11/2026', EU, false),
      M('Supprimer les droits de succession et l\'impôt sur la fortune immobilière.', 'Euodia, 23/11/2026', EU, false),
      M('280 milliards d\'euros d\'économies d\'ici 2032.', 'SAPERE, annonce du 21/11/2026', SAP, false)
    ],
    'jean-luc-melenchon': [
      M('SMIC à 1 700 € nets par mois et indexation des salaires sur l\'inflation.', 'L\'Avenir en commun 2027, partie 2, chapitre 2', 'https://melenchon2027.fr/programme/livre/une-economie-au-service-des-besoins/chapitre2'),
      M('Inscrire une « règle verte » dans la Constitution ; −65 % d\'émissions de gaz à effet de serre d\'ici 2033.', 'L\'Avenir en commun 2027, chapitre 1', 'https://melenchon2027.fr/programme/livre/pour-une-bifurcation-ecologique-et-sociale/chapitre1'),
      M('Passer à une VIe République par une assemblée constituante.', 'SAPERE, 29/11/2026', SAP, false)
    ],
    'fabien-roussel': [
      M('SMIC à 1 700 € nets.', 'Euodia, 23/11/2026', EU, false),
      M('Retraite à 60 ans à taux plein pour une carrière complète.', 'Euodia, 23/11/2026', EU, false),
      M('Prise en charge des soins à 100 % par la Sécurité sociale.', 'Euodia, 23/11/2026', EU, false)
    ],
    'raphael-glucksmann': [
      M('Sortir les EHPAD et les crèches de la logique marchande.', 'Lettre aux Français, Place publique, 25/08/2026', 'https://place-publique.eu/posts/2fgDdljEIy36rgxBjRyiQZ/raphael-glucksmann-sa-lettre-aux-francais'),
      M('Contribution exceptionnelle de 5 % sur les patrimoines de plus de 100 millions d\'euros, une seule année.', 'Euodia, 23/11/2026', EU, false),
      M('Plan écologique de 200 milliards d\'euros d\'investissements, dont un leasing social à 100 € par mois pour les voitures électriques.', 'Euodia, 23/11/2026', EU, false)
    ],
    'marine-tondelier': [
      M('Prendre en charge la santé reproductive et sexuelle à tous les âges (contraception, endométriose, infertilité, ménopause).', 'Les Écologistes, 09/09/2026', 'https://lesecologistes.fr/posts/s4ZJsRtDCRTlqnqfzGFP0/prendre-soin-de-notre-sante-reproductive-et-sexuelle-nos-propositions'),
      M('Adapter les littoraux, restaurer leurs écosystèmes et préserver les métiers de la mer.', 'Les Écologistes, 14/09/2026', 'https://lesecologistes.fr/posts/3E8JJgNWbKiAsuex9f3Iij/des-littoraux-a-vivre-a-proteger-et-a-transmettre'),
      M('Réduire le temps de travail à 32 heures, au moins pour certains métiers.', 'programmes-2027.fr, 30/11/2026', P27, false)
    ]
  };

  /* Photos : uniquement sous licence libre (Wikimedia Commons), fichiers copiés dans img/.
     Clé = identifiant de la carte. Exemple :
     'fabien-roussel': { file: 'img/fabien-roussel.jpg', author: 'Nom de l\'auteur', license: 'CC BY-SA 4.0',
                         url: 'https://commons.wikimedia.org/wiki/File:…', focus: '50% 25%' }
     Sans entrée, la carte garde son monogramme. */
  const PHOTOS = window.SCRUTIN_PHOTOS || {};

  /* ───────── Construction des cartes ───────── */
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const srcOf = s => typeof s === 'string' ? SRC[s] : s;
  const CARDS = [];
  const add = c => {
    c.photo = PHOTOS[c.id] || PHOTOS[c.person] || null;
    c.bio = BIOS[c.person] || null;
    c.program = PROGRAMMES[c.person] || null;
    c.source = srcOf(c.src);
    CARDS.push(c);
  };
  const figureNames = new Set(FIGURES.map(f => f.name));
  FIGURES.forEach(f => {
    const person = slug(f.name);
    /* Les candidats à la présidentielle n'existent qu'en légendaire */
    if (!f.candidate) add(Object.assign({}, f, { id: person, person, kind: f.rarity === 'commune' ? 'mayor' : 'figure' }));
    else add(Object.assign({}, f, { id: person + '-legende', person, rarity: 'legend', kind: 'legend', quote: QUOTES[person] || null }));
  });
  /* Maires : un maire déjà présent comme personnalité n'a pas de seconde carte */
  (window.SCRUTIN_MAYORS || []).forEach(m => {
    if (figureNames.has(m.name)) return;
    const person = slug(m.name);
    if (CARDS.some(c => c.id === person)) return;
    add({ id: person, person, kind: 'mayor', party: m.party, rarity: m.pop >= BIG_CITY ? 'peu' : 'commune', name: m.name,
      role: m.pop >= BIG_CITY ? 'Maire d\'une des plus grandes villes' : 'Maire', place: m.city, dept: m.dept, pop: m.pop,
      label: m.party === 'div' ? m.labelName : null, reelu: m.reelu, src: m.src, checked: 'source' });
  });

  /* Points de jeu, calculés par la même formule pour tout le monde, à partir de faits publics :
     ATQ (portée) = base de la rareté + taille du territoire (population de la commune pour un maire ; +10 pour une fonction nationale, +6 sinon) ;
     DEF (ancrage) = base de la rareté + 1 point par tranche de 4 ans depuis le premier mandat connu (Wikidata, 10 au plus),
     ou, sans cette donnée, +5 pour un maire réélu en 2026. Ces points ne jugent ni les idées ni le bilan de la personne. */
  const BASE = { commune: 40, peu: 55, rare: 68, ultra: 80, legend: 88 };
  const YEARS = window.SCRUTIN_YEARS || {};
  const NOW = 2026;
  CARDS.forEach(c => {
    const scope = c.kind === 'mayor'
      ? Math.max(0, Math.min(10, Math.round(10 * (Math.log10(c.pop || 20000) - 4.3) / 2)))
      : (c.candidate || /^(National|France)$/.test(c.place) ? 10 : 6);
    const first = YEARS[c.person];
    const anchor = first ? Math.min(10, Math.floor((NOW - first) / 4)) : (c.reelu ? 5 : 0);
    c.atk = Math.min(99, BASE[c.rarity] + scope);
    c.def = Math.min(99, BASE[c.rarity] + anchor);
    c.why = { scope, anchor, first: first || null };
    /* Actions : ce que la carte « joue », toujours des faits sourcés */
    c.moves = c.program ? c.program.map(m => ({ name: m.text, kind: 'Mesure du programme 2027', src: m })) :
      c.kind === 'mayor' ? [{ name: (c.reelu ? 'Réélection' : 'Élection') + ' à la mairie de ' + c.place + ' (mars 2026)', kind: 'Mandat' }] :
      [{ name: c.role, kind: 'Fonction' }];
  });

  /* Collections : par parti, dans l'ordre légendaire → ultra → rare → peu → maires (par taille de ville) ;
     les emplacements de personnalités sans personne vérifiée restent vides (« À compléter »). */
  const R = r => RARITIES[r].rank;
  PARTIES.forEach(p => {
    const mine = CARDS.filter(c => c.party === p.id);
    const legends = mine.filter(c => c.kind === 'legend');
    const firstFig = mine.find(x => x.kind === 'figure');
    const leads = mine.filter(c => c.kind === 'figure' && (c.candidate || (!legends.length && c === firstFig)));
    const figs = mine.filter(c => c.kind === 'figure' && !leads.includes(c));
    const mayors = mine.filter(c => c.kind === 'mayor').sort((a, b) => R(b.rarity) - R(a.rarity) || (b.pop || 0) - (a.pop || 0));
    const slots = [...legends, ...leads].map(c => c.id);
    if (!p.misc) {
      const used = figs.slice();
      FIGURE_SLOTS.forEach(r => {
        const i = used.findIndex(c => c.rarity === r);
        slots.push(i >= 0 ? used.splice(i, 1)[0].id : { empty: r });
      });
      used.forEach(c => slots.push(c.id));
    }
    mayors.forEach(c => slots.push(c.id));
    p.slots = slots;
    p.missing = slots.filter(s => typeof s === 'object').map(s => s.empty);
    let n = 0;
    slots.forEach(s => { n++; if (typeof s === 'string') CARDS.find(c => c.id === s).no = n; });
    p.counts = { figures: slots.length - mayors.length, mayors: mayors.length };
  });

  return { CHECKED_ON, RARITIES, RARITY_ORDER, SRC, PARTIES, CARDS, BIG_CITY };
})();

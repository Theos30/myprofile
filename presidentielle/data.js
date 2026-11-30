/*
 * Scrutin — données de la maquette (présidentielle 2027).
 *
 * Règles éditoriales :
 *  - mêmes emplacements pour chaque parti : 1 ultra rare, 1 rare, 2 peu communes, 2 communes ;
 *  - uniquement des faits vérifiables : nom, fonction, territoire. Aucun commentaire, aucune citation ;
 *  - chaque carte porte sa source et un statut de vérification (`checked` : 'source' = lu dans la source,
 *    'a-revoir' = mandat connu avant 2026, à reconfirmer avant publication) ;
 *  - un emplacement sans personne vérifiée reste vide (« À compléter ») plutôt que d'être rempli au hasard ;
 *  - pas de logo ; photo seulement si elle est sous licence libre et créditée (PHOTOS), sinon un monogramme.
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

  /* Biographies : lieu de naissance, formation et mandats antérieurs uniquement (pas d'affaires judiciaires ni d'opinions).
     Source : Wikipédia en français, lue le 30/11/2026 (certaines pages ne couvrent pas encore 2026). */
  const W = t => 'https://fr.wikipedia.org/wiki/' + t;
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
      c.photo = PHOTOS[c.id] || null;
      c.bio = BIOS[c.id] || null;
      c.program = PROGRAMMES[c.id] || null;
      c.no = pi * SLOTS.length + idx + 1;
      p.slots[idx] = c.id;
    });
    p.missing = p.slots.map((id, i) => id ? null : SLOTS[i]).filter(Boolean);
  });

  return { CHECKED_ON, RARITIES, RARITY_ORDER, SLOTS, SRC, PARTIES, CARDS };
})();

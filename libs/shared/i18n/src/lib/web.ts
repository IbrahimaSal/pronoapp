// Textes de l'app web. Les écrans mobiles gardent leurs textes en ligne ; le web les lit tous ici.

export const webTexts = {
  marque: {
    nom: 'MatchFlair',
    motMatch: 'MATCH',
    motFlair: 'FLAIR',
  },
  navigation: {
    principale: 'Navigation principale',
    accueil: 'Accueil',
    classement: 'Classement',
    competitions: 'Compétitions',
    profil: 'Profil',
  },
  android: {
    titrePage: 'MatchFlair : pronos entre amis',
    description:
      'MatchFlair, le jeu de pronostics de football entre amis, en ligues privées. Gratuit, sans argent.',
    accroche:
      'Fais confiance à ton flair. Le jeu de pronostics de football à jouer entre amis, en ligues privées. Gratuit, sans argent.',
    telechargerTitre: 'Télécharger pour Android',
    telechargerBouton: 'Télécharger MatchFlair (APK)',
    version: 'Version 1.0.0, Android 7 ou plus récent. Bientôt sur Google Play.',
    installerTitre: 'Installer en trois étapes',
    installerEtapes: [
      'Ouvre cette page sur ton téléphone Android et touche le bouton de téléchargement.',
      'Ouvre le fichier téléchargé. Si Android le demande, autorise ton navigateur à installer des applications (« Sources inconnues »).',
      'Si Play Protect affiche un avertissement, choisis « Installer quand même » : l\'application n\'est pas encore publiée sur Google Play.',
    ],
    principeTitre: 'Comment ça marche',
    principePoints: [
      'Crée ou rejoins une ligue privée avec un code.',
      'Pronostique le score avant le coup d\'envoi.',
      'Gagne des points selon ta précision et grimpe au classement de ta ligue.',
      'Les scores arrivent en direct pendant les matchs.',
    ],
    avertissement:
      'MatchFlair n\'est pas une application de paris : aucune mise, aucun gain, aucun achat de points.',
    piedDePage: 'MatchFlair, 2026.',
  },
  connexion: {
    titrePage: 'Connexion',
    titre: 'MatchFlair arrive sur le web',
    texte:
      'La connexion depuis le navigateur sera bientôt disponible. En attendant, joue sur Android.',
    bouton: 'Télécharger pour Android',
  },
  introuvable: {
    titre: 'Page introuvable',
    texte: 'Cette adresse ne mène à aucune page de MatchFlair.',
    bouton: 'Retour à l\'accueil',
  },
  erreur: {
    titre: 'Une erreur est survenue',
    texte: 'Le service ne répond pas pour le moment. Réessaie dans quelques instants.',
    bouton: 'Réessayer',
  },
  // Page de démonstration du gabarit, servie seulement hors production.
  demo: {
    titrePage: 'Gabarit',
    titre: 'Démonstration du gabarit',
    texte:
      'Contenu principal. Sa largeur de lecture est limitée sur ordinateur, et il ne déborde jamais sur téléphone.',
    carteTitre: 'Carte d\'exemple',
    carteTexte: 'Texte secondaire en t2, puis texte discret en t3 corrigé.',
    carteDiscret: 'Coup d\'envoi samedi à 21:00',
    carteAlerte: 'Pronostic refusé : le match a commencé.',
    panneauTitre: 'Panneau annexe',
    panneauTexte: 'Visible sur ordinateur uniquement, par exemple pour le classement d\'une ligue.',
    erreurReussie: 'Rendu réussi après un nouvel essai.',
  },
} as const;

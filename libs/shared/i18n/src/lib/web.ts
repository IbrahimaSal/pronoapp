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
  // Écran de connexion : textes repris de l'écran unique du mobile (vouvoiement), capitales mises par le style.
  connexion: {
    titrePage: 'Connexion',
    email: {
      titre: 'Bienvenue !',
      sousTitre: 'Entrez votre email pour commencer',
      champ: 'Email',
      bouton: 'Continuer',
    },
    motDePasse: {
      titre: 'Bon retour !',
      sousTitre: 'Entrez votre mot de passe',
      champ: 'Mot de passe',
      bouton: 'Se connecter',
    },
    compteGoogle: {
      titre: 'Bon retour !',
      sousTitre: 'Ce compte utilise Google',
      texte: 'Connectez-vous avec votre compte Google',
    },
    nouveau: {
      titre: 'Créer votre compte',
      sousTitre: 'Choisissez un mot de passe',
      champ: 'Mot de passe',
      confirmation: 'Confirmer le mot de passe',
      regle: '8 caractères min., une majuscule, une minuscule, un chiffre',
      conditions: 'J\'accepte les conditions d\'utilisation',
      bouton: 'Créer mon compte',
    },
    gmail: {
      titre: 'Adresse Gmail',
      texte: 'Créez votre compte en un geste avec Google',
      separateur: 'OU AVEC UN MOT DE PASSE',
    },
    code: {
      titre: 'Vérifiez votre email',
      sousTitre: 'Saisissez le code reçu par email',
      champ: 'Code de vérification',
      envoyeA: 'Code envoyé à',
      expiration: 'Le code expire dans 15 minutes',
      bouton: 'Valider',
      renvoyer: 'Renvoyer le code',
      renvoyerDans: (secondes: number) => `Renvoyer dans ${secondes} s`,
      renvoye: 'Nouveau code envoyé',
      renvoiImpossible: 'Envoi de l\'email impossible, réessayez',
    },
    ou: 'OU',
    google: 'Continuer avec Google',
    modifier: 'Modifier',
    erreurs: {
      emailVide: 'Veuillez entrer votre adresse email',
      emailInvalide: 'Email invalide',
      motDePasseVide: 'Veuillez entrer votre mot de passe',
      motsDePasseDifferents: 'Les mots de passe ne correspondent pas',
      identifiants: 'Email ou mot de passe incorrect',
      codeIncorrect: 'Code incorrect',
      codeExpire: 'Code expiré, demandez un nouveau code',
      codeBloque: 'Trop d\'essais, demandez un nouveau code',
      google: 'Erreur lors de la connexion avec Google',
      indisponible: 'Le service ne répond pas pour le moment. Réessayez dans quelques instants.',
    },
    sessionExpiree: 'Votre session a expiré, reconnectez-vous',
  },
  // Page protégée provisoire : US-101 la remplace par l'accueil joueur.
  accueil: {
    titrePage: 'Accueil',
    titre: (pseudo: string) => `Bonjour ${pseudo}`,
    texte: 'Les pronostics arrivent bientôt sur le web. En attendant, ils sont sur Android.',
    android: 'Télécharger pour Android',
    deconnexion: 'Se déconnecter',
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

# Assets

## Background Image

Pour activer l'image de fond du splash screen:

1. Ajoutez votre image `stadium-pattern.png` dans ce dossier
2. Dans `/mobile/src/screens/SplashScreen.tsx`, décommentez la ligne suivante:
   - Remplacez `<View style={styles.background}>`
   - Par `<ImageBackground source={require('../assets/stadium-pattern.png')} style={styles.background} resizeMode="cover">`

3. N'oubliez pas d'importer `ImageBackground` si ce n'est pas déjà fait (déjà importé dans le code actuel)

Le splash screen fonctionne actuellement avec un fond de couleur simple. Une fois l'image ajoutée, elle apparaîtra en arrière-plan.

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const AuthChoiceScreen: React.FC = () => {
  const navigation = useNavigation();

  const handleRegister = () => {
    navigation.navigate('Register' as never);
  };

  const handleLogin = () => {
    navigation.navigate('Login' as never);
  };

  const handleClose = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Close Button */}
      <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>BIF</Text>
        </View>

        {/* Buttons */}
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={[styles.btnLarge, styles.btnInscription]}
            onPress={handleRegister}
            activeOpacity={0.8}
          >
            <Text style={styles.btnInscriptionText}>S'INSCRIRE</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnLarge, styles.btnConnexion]}
            onPress={handleLogin}
            activeOpacity={0.8}
          >
            <Text style={styles.btnConnexionText}>CONNEXION</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight || 16 : 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(204, 183, 238, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeButtonText: {
    color: 'rgb(194, 209, 244)',
    fontSize: 24,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 40,
    paddingHorizontal: 20,
  },
  logoBox: {
    paddingVertical: 18,
    paddingHorizontal: 45,
    borderWidth: 3,
    borderColor: 'rgb(204, 183, 238)',
    borderRadius: 18,
    backgroundColor: 'rgba(37, 27, 94, 0.95)',
    shadowColor: 'rgba(204, 183, 238, 0.9)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  logoText: {
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: 4,
    color: 'rgb(194, 209, 244)',
    textShadowColor: 'rgba(204, 183, 238, 0.9)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  buttonGroup: {
    width: '100%',
    maxWidth: 300,
    gap: 12,
  },
  btnLarge: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInscription: {
    backgroundColor: 'rgb(204, 183, 238)',
    shadowColor: 'rgba(204, 183, 238, 0.4)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
  },
  btnInscriptionText: {
    color: 'rgb(37, 27, 94)',
    fontSize: 16,
    fontWeight: '700',
  },
  btnConnexion: {
    backgroundColor: 'rgb(104, 25, 145)',
    shadowColor: 'rgba(104, 25, 145, 0.4)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
  },
  btnConnexionText: {
    color: 'rgb(194, 209, 244)',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default AuthChoiceScreen;

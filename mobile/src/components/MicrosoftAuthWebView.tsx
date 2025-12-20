import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Text,
  SafeAreaView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { microsoftAuthWebViewService } from '../services/microsoftAuthWebView.service';

interface MicrosoftAuthWebViewProps {
  visible: boolean;
  onSuccess: (idToken: string) => void;
  onError: (error: Error) => void;
  onCancel: () => void;
}

export const MicrosoftAuthWebView: React.FC<MicrosoftAuthWebViewProps> = ({
  visible,
  onSuccess,
  onError,
  onCancel,
}) => {
  const [loading, setLoading] = useState(true);
  // Generate auth URL only once to avoid infinite loop
  const authUrl = useMemo(() => microsoftAuthWebViewService.getAuthUrl(), []);

  const handleNavigationStateChange = (navState: any) => {
    const { url } = navState;

    console.log('[MicrosoftAuthWebView] Navigation to:', url);

    try {
      // Vérifier si c'est notre redirect URI
      const idToken = microsoftAuthWebViewService.extractTokenFromUrl(url);

      if (idToken) {
        console.log('[MicrosoftAuthWebView] Token extracted successfully');
        onSuccess(idToken);
      }
    } catch (error) {
      console.error('[MicrosoftAuthWebView] Navigation error:', error);
      onError(error as Error);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onCancel}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Connexion Microsoft</Text>
          <View style={styles.placeholder} />
        </View>

        <WebView
          source={{ uri: authUrl }}
          onNavigationStateChange={handleNavigationStateChange}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#0066CC" />
            </View>
          )}
        />

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#0066CC" />
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  cancelButton: {
    padding: 8,
  },
  cancelText: {
    color: '#0066CC',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  placeholder: {
    width: 60,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
});

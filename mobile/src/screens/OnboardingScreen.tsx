import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Animated,
  Platform,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Slide {
  id: number;
  emoji: string;
  title: string;
  description: string;
  color: string;
  bgColor: string;
  shadowColor: string;
}

const slides: Slide[] = [
  {
    id: 1,
    emoji: '⚽',
    title: 'Prédis, Compare, Gagne',
    description:
      'Fais tes pronos sur tes matchs préférés et accumule des points en fonction de ta précision.',
    color: '#00d4ff',
    bgColor: 'rgba(0, 212, 255, 0.08)',
    shadowColor: 'rgba(0, 212, 255, 0.6)',
  },
  {
    id: 2,
    emoji: '🏆',
    title: 'Système de Scoring',
    description:
      'Score exact (+50 pts), Écart ±1 (+20 pts), Buteur (+10 pts), Carton rouge (bonus). Plus tu devines juste, plus tu gagnes!',
    color: 'rgb(204, 183, 238)',
    bgColor: 'rgba(204, 183, 238, 0.08)',
    shadowColor: 'rgba(204, 183, 238, 0.6)',
  },
  {
    id: 3,
    emoji: '👥',
    title: 'Joue avec tes Amis',
    description:
      'Crée des groupes privés, rejoins des compétitions et compare-toi à tes amis dans un classement en direct.',
    color: 'rgb(204, 183, 238)',
    bgColor: 'rgba(204, 183, 238, 0.08)',
    shadowColor: 'rgba(204, 183, 238, 0.6)',
  },
];

const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    {
      useNativeDriver: false,
      listener: (event: any) => {
        const offsetX = event.nativeEvent.contentOffset.x;
        const index = Math.round(offsetX / SCREEN_WIDTH);
        setCurrentIndex(index);
      },
    }
  );

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      scrollViewRef.current?.scrollTo({
        x: SCREEN_WIDTH * (currentIndex + 1),
        animated: true,
      });
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const handleFinish = () => {
    // Animate scale down then navigate
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Navigate to AuthChoice screen
      navigation.navigate('AuthChoice' as never);
    });
  };

  const handleClose = () => {
    navigation.goBack();
  };

  const currentSlide = slides[currentIndex];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Close Button */}
      <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>

      {/* Gradient Background */}
      <View style={styles.gradientBg} />

      {/* Carousel */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scrollView}
      >
        {slides.map((slide, index) => (
          <SlideItem key={slide.id} slide={slide} index={index} />
        ))}
      </ScrollView>

      {/* Bottom Section */}
      <Animated.View style={[styles.bottomSection, { transform: [{ scale: scaleAnim }] }]}>
        {/* Indicators */}
        <View style={styles.indicators}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                index === currentIndex
                  ? {
                      ...styles.indicatorActive,
                      backgroundColor: currentSlide.color,
                      shadowColor: currentSlide.shadowColor,
                    }
                  : styles.indicatorInactive,
              ]}
            />
          ))}
        </View>

        {/* Primary Button */}
        <TouchableOpacity
          style={[
            styles.btnPrimary,
            { backgroundColor: currentSlide.color, shadowColor: currentSlide.shadowColor },
          ]}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={styles.btnPrimaryText}>
            {currentIndex === slides.length - 1 ? 'Commencer!' : 'Suivant'}
          </Text>
        </TouchableOpacity>

        {/* Skip Button (hidden on last slide) */}
        {currentIndex < slides.length - 1 && (
          <TouchableOpacity style={styles.btnSkip} onPress={handleSkip}>
            <Text style={styles.btnSkipText}>Passer</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </SafeAreaView>
  );
};

const SlideItem: React.FC<{ slide: Slide; index: number }> = ({ slide }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        {/* Icon Container */}
        <Animated.View
          style={[
            styles.iconContainer,
            {
              borderColor: slide.color,
              backgroundColor: slide.bgColor,
              shadowColor: slide.shadowColor,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Text style={styles.emoji}>{slide.emoji}</Text>
        </Animated.View>

        {/* Content */}
        <View style={styles.contentContainer}>
          <Text style={styles.slideTitle}>{slide.title}</Text>
          <Text style={styles.slideDescription}>{slide.description}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0a0e27',
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight || 16 : 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeButtonText: {
    color: '#a0a9c9',
    fontSize: 20,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    width: SCREEN_WIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 80,
    paddingBottom: 120,
  },
  slideContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 30,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 10,
  },
  emoji: {
    fontSize: 56,
  },
  contentContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 16,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  slideDescription: {
    fontSize: 16,
    color: '#a0a9c9',
    lineHeight: 26,
    fontWeight: '400',
    textAlign: 'center',
  },
  bottomSection: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'android' ? 20 : 0,
    gap: 12,
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  indicator: {
    height: 4,
    borderRadius: 2,
  },
  indicatorActive: {
    width: 24,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 5,
  },
  indicatorInactive: {
    width: 8,
    backgroundColor: '#2d3748',
  },
  btnPrimary: {
    paddingVertical: 16,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  btnPrimaryText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  btnSkip: {
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSkipText: {
    color: '#a0a9c9',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});

export default OnboardingScreen;

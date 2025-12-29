import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';

interface DividerProps {
  /**
   * Pour une couleur unie, passer une seule couleur
   * Pour un dégradé, passer un tableau de couleurs
   */
  colors: string | string[];
  /**
   * Hauteur du séparateur
   */
  height?: number;
  /**
   * Marge verticale (au-dessus et en dessous)
   */
  marginVertical?: number;
  /**
   * Marge horizontale (gauche et droite)
   */
  marginHorizontal?: number;
  /**
   * Style personnalisé
   */
  style?: ViewStyle;
  /**
   * Direction du gradient (horizontal par défaut)
   */
  direction?: 'horizontal' | 'vertical';
}

export const Divider: React.FC<DividerProps> = ({
  colors,
  height = 1,
  marginVertical = 0,
  marginHorizontal = 0,
  style,
  direction = 'horizontal',
}) => {
  const isGradient = Array.isArray(colors);

  // Si c'est une couleur unie
  if (!isGradient) {
    return (
      <View
        style={[
          {
            height,
            backgroundColor: colors,
            marginVertical,
            marginHorizontal,
          },
          style,
        ]}
      />
    );
  }

  // Si c'est un dégradé
  const gradientId = `divider-grad-${Math.random()}`;
  const isHorizontal = direction === 'horizontal';

  return (
    <View
      style={[
        {
          height,
          marginVertical,
          marginHorizontal,
          width: '100%',
        },
        style,
      ]}
    >
      <Svg width="100%" height={height}>
        <Defs>
          <SvgLinearGradient
            id={gradientId}
            x1={isHorizontal ? '0%' : '50%'}
            y1={isHorizontal ? '50%' : '0%'}
            x2={isHorizontal ? '100%' : '50%'}
            y2={isHorizontal ? '50%' : '100%'}
          >
            {colors.map((color, index) => (
              <Stop
                key={index}
                offset={`${(index / (colors.length - 1)) * 100}%`}
                stopColor={color}
              />
            ))}
          </SvgLinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
};

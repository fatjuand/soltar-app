import { useEffect, useRef } from 'react';
import { Animated, ViewStyle, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';

interface BreathingCircleProps {
  size?: number;
  color?: string;
  inhaleSeconds?: number;
  exhaleSeconds?: number;
  style?: ViewStyle;
}

/**
 * A reusable breathing circle animation.
 * Expands on inhale, contracts on exhale.
 * Used in anxiety, SOS, and sleep screens.
 */
export function BreathingCircle({
  size = 200,
  color = Colors.anxiety,
  inhaleSeconds = 4,
  exhaleSeconds = 6,
  style,
}: BreathingCircleProps) {
  const scale = useRef(new Animated.Value(0.7)).current;
  const opacity = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 1,
            duration: inhaleSeconds * 1000,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: inhaleSeconds * 1000,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 0.7,
            duration: exhaleSeconds * 1000,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0.6,
            duration: exhaleSeconds * 1000,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [inhaleSeconds, exhaleSeconds]);

  return (
    <Animated.View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          transform: [{ scale }],
          opacity,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  circle: {
    shadowColor: '#4a9eff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 8,
  },
});

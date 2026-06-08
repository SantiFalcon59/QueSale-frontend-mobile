import React, { useRef } from 'react';
import { Animated, TouchableOpacity, TouchableOpacityProps, Platform } from 'react-native';

interface AnimatedPressProps extends TouchableOpacityProps {
  scaleTo?: number;
}

export default function AnimatedPress({
  children,
  scaleTo = 0.96,
  style,
  ...props
}: AnimatedPressProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const useNativeDriver = Platform.OS !== 'web';

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: scaleTo,
      useNativeDriver,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  return (
    <TouchableOpacity
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.9}
      {...props}
    >
      <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
}

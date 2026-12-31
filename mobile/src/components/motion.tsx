import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export const MOTION = {
  easeOut: Easing.out(Easing.cubic),
  easeIn: Easing.in(Easing.cubic),
  spring: { tension: 120, friction: 14, useNativeDriver: true as const },
  pressSpring: { tension: 260, friction: 18, useNativeDriver: true as const },
  sheetSpring: { tension: 85, friction: 13, useNativeDriver: true as const },
};

/** Smooth staggered entrance (opacity + subtle translateY/scale on the native UI thread). */
export function FadeInView({
  children,
  delay = 0,
  duration = 320,
  offsetY = 14,
  scaleFrom = 1,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  offsetY?: number;
  scaleFrom?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;
  const scale = useRef(new Animated.Value(scaleFrom)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: MOTION.easeOut,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: Math.round(duration * 1.15),
        delay,
        easing: MOTION.easeOut,
        useNativeDriver: true,
      }),
      ...(scaleFrom !== 1
        ? [
            Animated.spring(scale, {
              toValue: 1,
              delay,
              ...MOTION.spring,
            }),
          ]
        : []),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, duration, opacity, scale, scaleFrom, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Tactile spring-scale Pressable for cards, tiles, and buttons. */
export function AnimatedPressable({
  children,
  scaleTo = 0.965,
  style,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: Omit<PressableProps, 'children'> & {
  children: React.ReactNode;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const {
    flex,
    flexGrow,
    flexShrink,
    alignSelf,
    width,
    minWidth,
    ...innerStyle
  } = StyleSheet.flatten(style) ?? {};
  const outerStyle: ViewStyle = {
    ...(flex !== undefined ? { flex } : {}),
    ...(flexGrow !== undefined ? { flexGrow } : {}),
    ...(flexShrink !== undefined ? { flexShrink } : {}),
    ...(alignSelf !== undefined ? { alignSelf } : {}),
    ...(width !== undefined ? { width } : {}),
    ...(minWidth !== undefined ? { minWidth } : {}),
  };

  function handleIn(e: any) {
    if (!disabled) {
      Animated.spring(scale, { toValue: scaleTo, ...MOTION.pressSpring }).start();
    }
    onPressIn?.(e);
  }

  function handleOut(e: any) {
    Animated.spring(scale, { toValue: 1, ...MOTION.pressSpring }).start();
    onPressOut?.(e);
  }

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={handleIn}
      onPressOut={handleOut}
      style={outerStyle}
    >
      <Animated.View style={[innerStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Gentle pop animation for bottom-tab icons when focused. */
export function AnimatedTabIcon({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  const scale = useRef(new Animated.Value(focused ? 1.08 : 1)).current;
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    if (focused) {
      scale.setValue(0.86);
      Animated.spring(scale, {
        toValue: 1.08,
        tension: 210,
        friction: 11,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.spring(scale, {
        toValue: 1,
        tension: 180,
        friction: 16,
        useNativeDriver: true,
      }).start();
    }
  }, [focused, scale]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

/** Custom fade-backdrop + spring slide-up sheet modal with smooth exit animation. */
export function AnimatedSheetModal({
  visible,
  onClose,
  children,
  sheetStyle,
  backdropOpacity = 0.58,
  centered = false,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  sheetStyle?: StyleProp<ViewStyle>;
  backdropOpacity?: number;
  centered?: boolean;
}) {
  const [rendered, setRendered] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const screenH = Dimensions.get('window').height;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.spring(progress, {
        toValue: 1,
        ...MOTION.sheetSpring,
      }).start();
    } else if (rendered) {
      Animated.timing(progress, {
        toValue: 0,
        duration: 210,
        easing: MOTION.easeIn,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible, rendered, progress]);

  if (!rendered) return null;

  const overlayAlpha = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, backdropOpacity],
  });

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: centered ? [24, 0] : [Math.min(screenH * 0.65, 520), 0],
  });

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: centered ? [0.94, 1] : [1, 1],
  });

  return (
    <Modal visible={rendered} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, centered && styles.centered]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#0a0f1e', opacity: overlayAlpha },
          ]}
        />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          style={[
            sheetStyle,
            {
              opacity: centered ? progress : 1,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Subtle slowly drifting ambient glow orb for auth screens. */
export function FloatingOrb({
  size,
  color,
  style,
  driftY = 18,
  driftX = 10,
  duration = 6500,
}: {
  size: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  driftY?: number;
  driftX?: number;
  duration?: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, duration]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, driftY],
              }),
            },
            {
              translateX: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, driftX],
              }),
            },
          ],
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  centered: {
    justifyContent: 'center',
    padding: 20,
  },
});

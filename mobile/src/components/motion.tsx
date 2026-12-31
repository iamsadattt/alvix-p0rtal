import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const MOTION = {
  navDuration: 240,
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
  opacityFrom = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  offsetY?: number;
  scaleFrom?: number;
  opacityFrom?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(opacityFrom)).current;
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
      scale.stopAnimation();
      Animated.spring(scale, { toValue: scaleTo, ...MOTION.pressSpring }).start();
    }
    onPressIn?.(e);
  }

  function handleOut(e: any) {
    scale.stopAnimation();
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

/** Material 3-inspired animated active pill + gentle pop for bottom-tab icons. */
export function AnimatedTabIcon({
  focused,
  children,
  pillColor = '#eff6ff',
}: {
  focused: boolean;
  children: React.ReactNode;
  pillColor?: string;
}) {
  const scale = useRef(new Animated.Value(focused ? 1.04 : 1)).current;
  const pill = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    scale.stopAnimation();
    pill.stopAnimation();
    if (focused) {
      scale.setValue(0.9);
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1.04,
          tension: 240,
          friction: 14,
          useNativeDriver: true,
        }),
        Animated.timing(pill, {
          toValue: 1,
          duration: 180,
          easing: MOTION.easeOut,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          tension: 220,
          friction: 18,
          useNativeDriver: true,
        }),
        Animated.timing(pill, {
          toValue: 0,
          duration: 140,
          easing: MOTION.easeOut,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [focused, pill, scale]);

  return (
    <View style={styles.tabIconWrap}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tabPill,
          {
            backgroundColor: pillColor,
            opacity: pill,
            transform: [
              {
                scaleX: pill.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.55, 1],
                }),
              },
              {
                scaleY: pill.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.85, 1],
                }),
              },
            ],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
    </View>
  );
}

/**
 * Flash-free native-driver micro-glide for tab screen content.
 * Keeps opacity strictly at 1 so the underlying background never bleeds through.
 */
export function TabFocusSlide({
  children,
  style,
  offsetY = 6,
  duration = 160,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  offsetY?: number;
  duration?: number;
}) {
  const translateY = useRef(new Animated.Value(0)).current;
  const didFocusOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!didFocusOnce.current) {
        didFocusOnce.current = true;
        return;
      }
      translateY.stopAnimation();
      translateY.setValue(offsetY);
      const anim = Animated.timing(translateY, {
        toValue: 0,
        duration,
        easing: MOTION.easeOut,
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }, [duration, offsetY, translateY]),
  );

  return (
    <Animated.View style={[{ flex: 1 }, style, { transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Directional horizontal slide transition for bottom tabs (tap-only, native driver).
 * - Moving to a tab further right: old screen exits left, new screen enters from right.
 * - Moving to a tab further left: old screen exits right, new screen enters from left.
 * Both screens stay strictly at opacity 1 on a solid surface background (zero flash).
 */
export function makeDirectionalTabTransition(width: number, surfaceColor = '#f8fafc') {
  return {
    transitionSpec: {
      animation: 'timing' as const,
      config: {
        duration: MOTION.navDuration,
        easing: MOTION.easeOut,
      },
    },
    sceneStyleInterpolator: ({ current }: { current: { progress: Animated.AnimatedInterpolation<number> } }) => ({
      sceneStyle: {
        opacity: 1,
        backgroundColor: surfaceColor,
        transform: [
          {
            translateX: current.progress.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: [-width, 0, width],
            }),
          },
        ],
      },
    }),
  };
}

/**
 * Matching edge-to-edge horizontal stack transition for JSStack (same duration & easing
 * as bottom-tab slides, because Android NativeStack ignores custom animationDuration and
 * hardcodes config_mediumAnimTime = 400ms).
 */
export function makeUnifiedStackTransition(surfaceColor = '#f8fafc') {
  const spec = {
    animation: 'timing' as const,
    config: {
      duration: MOTION.navDuration,
      easing: MOTION.easeOut,
    },
  };
  return {
    transitionSpec: { open: spec, close: spec },
    cardStyleInterpolator: ({
      current,
      next,
      layouts: { screen },
    }: {
      current: { progress: Animated.AnimatedInterpolation<number> };
      next?: { progress: Animated.AnimatedInterpolation<number> };
      layouts: { screen: { width: number } };
    }) => {
      const translateFocused = current.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [screen.width, 0],
        extrapolate: 'clamp',
      });
      const translateUnfocused = next
        ? next.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -screen.width],
            extrapolate: 'clamp',
          })
        : 0;
      return {
        cardStyle: {
          opacity: 1,
          backgroundColor: surfaceColor,
          transform: [
            {
              translateX: Animated.add(translateFocused, translateUnfocused),
            },
          ],
        },
      };
    },
  };
}

/** Fixed top navy header bar rendered outside <Tabs> so tab slides never move or fade it. */
export function AnchoredHeader({
  title,
  backgroundColor = '#0e1630',
}: {
  title: string;
  backgroundColor?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.anchoredHeader, { paddingTop: insets.top, backgroundColor }]}>
      <View style={styles.anchoredHeaderInner}>
        <Text style={styles.anchoredHeaderTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
    </View>
  );
}

/** Tab bar press wrapper without React Navigation's oversized grey Android ripple. */
export function CleanTabButton({
  android_ripple: _ignored,
  style,
  children,
  ...rest
}: any) {
  return (
    <Pressable
      {...rest}
      android_ripple={{ color: 'transparent', borderless: false }}
      style={({ pressed }) => [style, pressed && { opacity: 0.9 }]}
    >
      {children}
    </Pressable>
  );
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
    progress.stopAnimation();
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
    <Modal
      visible={rendered}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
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
  tabIconWrap: {
    width: 56,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPill: {
    position: 'absolute',
    width: 54,
    height: 30,
    borderRadius: 15,
  },
  anchoredHeader: {
    width: '100%',
  },
  anchoredHeaderInner: {
    height: 56,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  anchoredHeaderTitle: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 17,
  },
});

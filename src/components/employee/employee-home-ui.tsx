import { useEffect, useState, type PropsWithChildren } from 'react';
import {
  Image,
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import LottieView from 'lottie-react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ThemeColors } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const CIRCLE_SIZE = 68;
const CIRCLE_RADIUS = 28;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;
const animatedOnceKeys = new Set<string>();

type MotionPressableProps = Omit<
  PressableProps,
  'style' | 'onPressIn' | 'onPressOut'
> & {
  style?: StyleProp<ViewStyle>;
};

export function MotionPressable({
  children,
  style,
  ...props
}: PropsWithChildren<MotionPressableProps>) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const animateScale = (value: number) => {
    if (!reduceMotion) {
      scale.value = withTiming(value, { duration: 120 });
    }
  };

  return (
    <AnimatedPressable
      {...props}
      onPressIn={() => animateScale(0.97)}
      onPressOut={() => animateScale(1)}
      style={[style, animatedStyle]}>
      {children}
    </AnimatedPressable>
  );
}

export function FloatingIcon({ children }: PropsWithChildren) {
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  useEffect(() => {
    if (reduceMotion) {
      offset.value = 0;
      return;
    }

    offset.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 360 }),
        withTiming(0, { duration: 360 }),
      ),
      -1,
      true,
    );
    return () => cancelAnimation(offset);
  }, [offset, reduceMotion]);

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

export function EmployeeLogoBadge() {
  return (
    <Image
      source={require('../../../assets/images/tn29-logo.png')}
      resizeMode="contain"
      accessibilityLabel="TN 29"
      style={styles.logoBadge}
    />
  );
}

const AVATAR_COLORS = [
  ThemeColors.secondaryText,
  ThemeColors.present,
  ThemeColors.late,
  ThemeColors.absent,
] as const;

export function EmployeeInitialsAvatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`
    : (parts[0] ?? '?').slice(0, 2);
  const colorIndex = [...name].reduce((total, character) => total + character.charCodeAt(0), 0);

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name} avatar`}
      style={[styles.avatar, { backgroundColor: AVATAR_COLORS[colorIndex % AVATAR_COLORS.length] }]}>
      <Animated.Text style={styles.avatarInitials}>{initials.toUpperCase()}</Animated.Text>
    </Animated.View>
  );
}

export function AnimatedNumber({
  value,
  suffix = '',
  style,
}: {
  value: number;
  suffix?: string;
  style?: StyleProp<TextStyle>;
}) {
  const reduceMotion = useReducedMotion();
  const count = useSharedValue(0);
  const [displayValue, setDisplayValue] = useState(reduceMotion ? value : 0);

  useAnimatedReaction(
    () => Math.round(count.value),
    (current, previous) => {
      if (current !== previous) {
        runOnJS(setDisplayValue)(current);
      }
    },
    [value],
  );

  useEffect(() => {
    if (reduceMotion) {
      count.value = value;
      setDisplayValue(value);
      return;
    }

    count.value = 0;
    count.value = withTiming(value, { duration: 360 });
    return () => cancelAnimation(count);
  }, [count, reduceMotion, value]);

  return <Animated.Text style={style}>{displayValue}{suffix}</Animated.Text>;
}

export function PunchProgressRing({
  progress,
  label = "Today's attendance punches",
  showLabel = true,
}: {
  progress: number;
  label?: string;
  showLabel?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const animatedProgress = useSharedValue(reduceMotion ? progress : 0);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCLE_CIRCUMFERENCE * (1 - animatedProgress.value),
  }));
  const percent = Math.round(progress * 100);

  useEffect(() => {
    if (reduceMotion) {
      animatedProgress.value = progress;
      return;
    }

    animatedProgress.value = 0;
    animatedProgress.value = withTiming(progress, { duration: 380 });
    return () => cancelAnimation(animatedProgress);
  }, [animatedProgress, progress, reduceMotion]);

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={styles.progressRing}>
      <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} viewBox="0 0 68 68">
        <Circle
          cx="34"
          cy="34"
          r={CIRCLE_RADIUS}
          fill="none"
          stroke={ThemeColors.whiteOverlayLight}
          strokeWidth="5"
        />
        <AnimatedCircle
          cx="34"
          cy="34"
          r={CIRCLE_RADIUS}
          fill="none"
          stroke={ThemeColors.lime}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={[CIRCLE_CIRCUMFERENCE, CIRCLE_CIRCUMFERENCE]}
          transform="rotate(-90 34 34)"
          animatedProps={animatedProps}
        />
      </Svg>
      {showLabel ? <AnimatedNumber value={percent} suffix="%" style={styles.progressLabel} /> : null}
    </Animated.View>
  );
}

export function AnimatedProgressBar({
  progress,
  color,
  trackColor,
  height = 8,
  animateOnceKey,
}: {
  progress: number;
  color: string;
  trackColor: string;
  height?: number;
  animateOnceKey?: string;
}) {
  const reduceMotion = useReducedMotion();
  const boundedProgress = Math.max(0, Math.min(1, progress));
  const shouldAnimateOnMount =
    !reduceMotion && (!animateOnceKey || !animatedOnceKeys.has(animateOnceKey));
  const animatedProgress = useSharedValue(shouldAnimateOnMount ? 0 : boundedProgress);
  const animatedProps = useAnimatedProps(() => ({
    width: 100 * animatedProgress.value,
  }));

  useEffect(() => {
    if (reduceMotion) {
      animatedProgress.value = boundedProgress;
      return;
    }

    if (animateOnceKey) {
      if (animatedOnceKeys.has(animateOnceKey)) {
        animatedProgress.value = boundedProgress;
        return;
      }
      animatedOnceKeys.add(animateOnceKey);
    }

    animatedProgress.value = 0;
    animatedProgress.value = withTiming(boundedProgress, { duration: 420 });
    return () => cancelAnimation(animatedProgress);
  }, [animateOnceKey, animatedProgress, boundedProgress, reduceMotion]);

  return (
    <Svg
      width="100%"
      height={height}
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
    >
      <Rect x="0" y="0" width="100" height={height} rx={height / 2} fill={trackColor} />
      <AnimatedRect
        x="0"
        y="0"
        height={height}
        rx={height / 2}
        fill={color}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}

export function AnimatedHoursBar({
  progress,
  color,
  trackColor,
  animateOnceKey,
}: {
  progress: number;
  color: string;
  trackColor: string;
  animateOnceKey?: string;
}) {
  const reduceMotion = useReducedMotion();
  const maxHeight = 56;
  const boundedProgress = Math.max(0, Math.min(1, progress));
  const shouldAnimateOnMount =
    !reduceMotion && (!animateOnceKey || !animatedOnceKeys.has(animateOnceKey));
  const animatedHeight = useSharedValue(shouldAnimateOnMount ? 0 : maxHeight * boundedProgress);
  const animatedStyle = useAnimatedStyle(() => ({
    height: animatedHeight.value,
  }));

  useEffect(() => {
    if (reduceMotion) {
      animatedHeight.value = maxHeight * boundedProgress;
      return;
    }

    if (animateOnceKey) {
      if (animatedOnceKeys.has(animateOnceKey)) {
        animatedHeight.value = maxHeight * boundedProgress;
        return;
      }
      animatedOnceKeys.add(animateOnceKey);
    }

    animatedHeight.value = withTiming(maxHeight * boundedProgress, { duration: 420 });
    return () => cancelAnimation(animatedHeight);
  }, [animateOnceKey, animatedHeight, boundedProgress, reduceMotion]);

  return (
    <View style={[styles.hoursBarTrack, { backgroundColor: trackColor }]}>
      <Animated.View style={[styles.hoursBarFill, animatedStyle, { backgroundColor: color }]} />
    </View>
  );
}

export function EmployeeEmptyAnimation() {
  const reduceMotion = useReducedMotion();

  return (
    <LottieView
      source={require('../../../assets/animations/no-tasks.json')}
      autoPlay={!reduceMotion}
      loop={!reduceMotion}
      style={styles.emptyAnimation}
    />
  );
}

const styles = {
  logoBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: ThemeColors.card,
    padding: 5,
  },
  avatar: {
    width: 46,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: ThemeColors.whiteOverlayBorder,
  },
  avatarInitials: {
    color: ThemeColors.white,
    fontSize: 15,
    fontWeight: '700' as const,
  },
  progressRing: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  progressLabel: {
    position: 'absolute' as const,
    color: ThemeColors.white,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  emptyAnimation: {
    width: 92,
    height: 66,
    alignSelf: 'center' as const,
  },
  hoursBarTrack: {
    height: 56,
    width: 12,
    justifyContent: 'flex-end' as const,
    overflow: 'hidden' as const,
    borderRadius: 6,
  },
  hoursBarFill: {
    width: '100%' as const,
    borderRadius: 6,
  },
};

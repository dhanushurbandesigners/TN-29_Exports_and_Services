import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AttendancePalette } from '@/constants/theme';

const FONT_FAMILY = Platform.select({
  ios: 'system-ui',
  android: 'sans-serif',
  default: 'sans-serif',
});

const SPLASH_SPRING = {
  damping: 17,
  stiffness: 160,
  mass: 0.8,
};

export default function Index() {
  const reduceMotion = useReducedMotion();
  const clockProgress = useSharedValue(reduceMotion ? 1 : 0);
  const clockOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const glowProgress = useSharedValue(reduceMotion ? 1 : 0);
  const ringProgress = useSharedValue(reduceMotion ? 1 : 0);
  const hourHandProgress = useSharedValue(reduceMotion ? 1 : 0);
  const minuteHandProgress = useSharedValue(reduceMotion ? 1 : 0);
  const checkProgress = useSharedValue(reduceMotion ? 1 : 0);
  const wordmarkProgress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!reduceMotion) {
      clockProgress.value = withSpring(1, SPLASH_SPRING);
      clockOpacity.value = withTiming(1, {
        duration: 380,
        easing: Easing.out(Easing.cubic),
      });
      glowProgress.value = withDelay(
        100,
        withTiming(1, {
          duration: 650,
          easing: Easing.out(Easing.cubic),
        }),
      );
      ringProgress.value = withDelay(
        100,
        withTiming(1, {
          duration: 650,
          easing: Easing.out(Easing.cubic),
        }),
      );
      hourHandProgress.value = withDelay(
        770,
        withTiming(1, {
          duration: 580,
          easing: Easing.out(Easing.cubic),
        }),
      );
      minuteHandProgress.value = withDelay(
        770,
        withTiming(1, {
          duration: 650,
          easing: Easing.out(Easing.cubic),
        }),
      );
      checkProgress.value = withDelay(1450, withSpring(1, SPLASH_SPRING));
      wordmarkProgress.value = withDelay(
        1880,
        withTiming(1, {
          duration: 460,
          easing: Easing.out(Easing.cubic),
        }),
      );
    }

    const navigationDelay = reduceMotion ? 450 : 2700;
    const navigationTimeout = setTimeout(() => {
      router.replace('/(auth)/login');
    }, navigationDelay);

    return () => clearTimeout(navigationTimeout);
  }, [
    checkProgress,
    clockOpacity,
    clockProgress,
    glowProgress,
    hourHandProgress,
    minuteHandProgress,
    reduceMotion,
    ringProgress,
    wordmarkProgress,
  ]);

  const clockStyle = useAnimatedStyle(() => ({
    opacity: clockOpacity.value,
    transform: [{ scale: 0.9 + 0.1 * clockProgress.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.11 * glowProgress.value,
    transform: [{ scale: 0.86 + 0.2 * glowProgress.value }],
  }));
  const ringTopStyle = useAnimatedStyle(() => ({
    opacity: Math.min(ringProgress.value * 4, 1),
  }));
  const ringRightStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min((ringProgress.value - 0.25) * 4, 1)),
  }));
  const ringBottomStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min((ringProgress.value - 0.5) * 4, 1)),
  }));
  const ringLeftStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min((ringProgress.value - 0.75) * 4, 1)),
  }));
  const hourHandStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${-128 + 73 * hourHandProgress.value}deg` }],
  }));
  const minuteHandStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${-225 + 225 * minuteHandProgress.value}deg` }],
  }));
  const checkStyle = useAnimatedStyle(() => ({
    opacity: Math.min(checkProgress.value, 1),
    transform: [{ scale: 0.58 + 0.42 * checkProgress.value }],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkProgress.value,
    transform: [{ scale: 0.97 + 0.03 * wordmarkProgress.value }],
  }));

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.clockStage}>
          <Animated.View style={[styles.clockGlow, glowStyle]} />
          <Animated.View style={[styles.clockOuter, clockStyle]}>
            <Animated.View
              style={[styles.clockRingSegment, styles.clockRingTop, ringTopStyle]}
            />
            <Animated.View
              style={[styles.clockRingSegment, styles.clockRingRight, ringRightStyle]}
            />
            <Animated.View
              style={[styles.clockRingSegment, styles.clockRingBottom, ringBottomStyle]}
            />
            <Animated.View
              style={[styles.clockRingSegment, styles.clockRingLeft, ringLeftStyle]}
            />
            <View style={styles.clockFace}>
              <View style={[styles.clockMarker, styles.clockMarkerTop]} />
              <View style={[styles.clockMarker, styles.clockMarkerRight]} />
              <View style={[styles.clockMarker, styles.clockMarkerBottom]} />
              <View style={[styles.clockMarker, styles.clockMarkerLeft]} />

              <View style={styles.clockCenter}>
                <Animated.View style={[styles.handPivot, hourHandStyle]}>
                  <View style={styles.hourHand} />
                </Animated.View>
                <Animated.View style={[styles.handPivot, minuteHandStyle]}>
                  <View style={styles.minuteHand} />
                </Animated.View>
              </View>
              <View style={styles.clockHub} />

              <Animated.View style={[styles.checkBadge, checkStyle]}>
                <Text style={styles.checkMark} accessibilityLabel="Attendance checked">
                  ✓
                </Text>
              </Animated.View>
            </View>
          </Animated.View>
        </View>

        <Animated.Text style={[styles.wordmark, wordmarkStyle]}>
          ATTENDANCE MANAGEMENT
        </Animated.Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AttendancePalette.darkTeal,
    paddingHorizontal: 24,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockStage: {
    width: 184,
    height: 184,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  clockGlow: {
    position: 'absolute',
    width: 184,
    height: 184,
    borderRadius: 92,
    backgroundColor: AttendancePalette.champagneGold,
  },
  clockOuter: {
    width: 156,
    height: 156,
    borderRadius: 78,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AttendancePalette.deepTeal,
  },
  clockRingSegment: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    borderRadius: 78,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  clockRingTop: {
    borderTopColor: AttendancePalette.champagneGold,
  },
  clockRingRight: {
    borderRightColor: AttendancePalette.champagneGold,
  },
  clockRingBottom: {
    borderBottomColor: AttendancePalette.champagneGold,
  },
  clockRingLeft: {
    borderLeftColor: AttendancePalette.champagneGold,
  },
  clockFace: {
    width: 138,
    height: 138,
    borderRadius: 69,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AttendancePalette.ivory,
    borderWidth: 1,
    borderColor: AttendancePalette.softGold,
  },
  clockMarker: {
    position: 'absolute',
    borderRadius: 2,
    backgroundColor: AttendancePalette.deepTeal,
  },
  clockMarkerTop: {
    top: 10,
    left: '50%',
    width: 3,
    height: 9,
    marginLeft: -1.5,
  },
  clockMarkerRight: {
    right: 10,
    top: '50%',
    width: 9,
    height: 3,
    marginTop: -1.5,
  },
  clockMarkerBottom: {
    bottom: 10,
    left: '50%',
    width: 3,
    height: 9,
    marginLeft: -1.5,
  },
  clockMarkerLeft: {
    left: 10,
    top: '50%',
    width: 9,
    height: 3,
    marginTop: -1.5,
  },
  clockCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 0,
    height: 0,
  },
  handPivot: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 0,
    height: 0,
  },
  hourHand: {
    position: 'absolute',
    left: -2,
    bottom: 0,
    width: 4,
    height: 27,
    borderRadius: 3,
    backgroundColor: AttendancePalette.deepTeal,
  },
  minuteHand: {
    position: 'absolute',
    left: -1.5,
    bottom: 0,
    width: 3,
    height: 41,
    borderRadius: 2,
    backgroundColor: AttendancePalette.deepTeal,
  },
  clockHub: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 10,
    height: 10,
    marginTop: -5,
    marginLeft: -5,
    borderRadius: 5,
    backgroundColor: AttendancePalette.champagneGold,
    borderWidth: 2,
    borderColor: AttendancePalette.ivory,
  },
  checkBadge: {
    position: 'absolute',
    right: 0,
    bottom: 1,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    borderWidth: 2,
    borderColor: AttendancePalette.ivory,
    backgroundColor: AttendancePalette.champagneGold,
  },
  checkMark: {
    color: AttendancePalette.darkTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 20,
    lineHeight: 23,
    fontWeight: '700',
  },
  wordmark: {
    width: '100%',
    color: AttendancePalette.ivory,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.7,
    textAlign: 'center',
  },
});

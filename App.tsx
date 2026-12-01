import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Metrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppErrorBoundary, lazyWithRetry } from './src/components/AppErrorBoundary';
import { JungleBackground } from './src/components/JungleBackground';
import { WhitLoadingScreen } from './src/components/WhitLoadingScreen';
import { AppProvider, useApp } from './src/context/AppContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { COLORS } from './src/theme';

// Route-level code splitting with automatic transient retry & fresh-deploy recovery
const AnimalPeekabooGame = lazyWithRetry(() =>
  import('./src/games/AnimalPeekabooGame').then((m) => ({ default: m.AnimalPeekabooGame }))
);
const ArcticCatchGame = lazyWithRetry(() =>
  import('./src/games/ArcticCatchGame').then((m) => ({ default: m.ArcticCatchGame }))
);
const BabyMatchGame = lazyWithRetry(() =>
  import('./src/games/BabyMatchGame').then((m) => ({ default: m.BabyMatchGame }))
);
const BallPassGame = lazyWithRetry(() =>
  import('./src/games/BallPassGame').then((m) => ({ default: m.BallPassGame }))
);
const BubblePopGame = lazyWithRetry(() =>
  import('./src/games/BubblePopGame').then((m) => ({ default: m.BubblePopGame }))
);
const ColorSafariGame = lazyWithRetry(() =>
  import('./src/games/ColorSafariGame').then((m) => ({ default: m.ColorSafariGame }))
);
const CountingZooGame = lazyWithRetry(() =>
  import('./src/games/CountingZooGame').then((m) => ({ default: m.CountingZooGame }))
);
const JungleJigsawGame = lazyWithRetry(() =>
  import('./src/games/JungleJigsawGame').then((m) => ({ default: m.JungleJigsawGame }))
);
const JungleMusicGame = lazyWithRetry(() =>
  import('./src/games/JungleMusicGame').then((m) => ({ default: m.JungleMusicGame }))
);
const JunglePicnicGame = lazyWithRetry(() =>
  import('./src/games/JunglePicnicGame').then((m) => ({ default: m.JunglePicnicGame }))
);
const LetterSafariGame = lazyWithRetry(() =>
  import('./src/games/LetterSafariGame').then((m) => ({ default: m.LetterSafariGame }))
);
const LineMatchGame = lazyWithRetry(() =>
  import('./src/games/LineMatchGame').then((m) => ({ default: m.LineMatchGame }))
);
const ShapeSorterGame = lazyWithRetry(() =>
  import('./src/games/ShapeSorterGame').then((m) => ({ default: m.ShapeSorterGame }))
);
const SizeSorterGame = lazyWithRetry(() =>
  import('./src/games/SizeSorterGame').then((m) => ({ default: m.SizeSorterGame }))
);
const TraceTrailGame = lazyWithRetry(() =>
  import('./src/games/TraceTrailGame').then((m) => ({ default: m.TraceTrailGame }))
);
const ZooBandGame = lazyWithRetry(() =>
  import('./src/games/ZooBandGame').then((m) => ({ default: m.ZooBandGame }))
);
const ZooColoringGame = lazyWithRetry(() =>
  import('./src/games/ZooColoringGame').then((m) => ({ default: m.ZooColoringGame }))
);
const ZooPlaygroundGame = lazyWithRetry(() =>
  import('./src/games/ZooPlaygroundGame').then((m) => ({ default: m.ZooPlaygroundGame }))
);

// Lazy-load secondary modals & Whit's Guided Adventure trail only when opened
const ParentalGateModal = lazyWithRetry(() =>
  import('./src/components/ParentalGateModal').then((m) => ({ default: m.ParentalGateModal }))
);
const PaywallModal = lazyWithRetry(() =>
  import('./src/components/PaywallModal').then((m) => ({ default: m.PaywallModal }))
);
const StarJarModal = lazyWithRetry(() =>
  import('./src/components/StarJarModal').then((m) => ({ default: m.StarJarModal }))
);
const BedtimeModal = lazyWithRetry(() =>
  import('./src/components/BedtimeModal').then((m) => ({ default: m.BedtimeModal }))
);
const WhitAdventureTrail = lazyWithRetry(() =>
  import('./src/components/WhitAdventureTrail').then((m) => ({ default: m.WhitAdventureTrail }))
);

// On Web, SafeAreaProvider starts with `insets = null` and renders nothing until its
// useEffect runs unless initialMetrics is provided. Supplying immediate window metrics
// guarantees synchronous first-frame rendering with zero blank flash.
const WEB_INITIAL_METRICS: Metrics | undefined =
  Platform.OS === 'web'
    ? {
        frame: {
          x: 0,
          y: 0,
          width:
            typeof window !== 'undefined'
              ? window.innerWidth
              : Dimensions.get('window').width,
          height:
            typeof window !== 'undefined'
              ? window.innerHeight
              : Dimensions.get('window').height,
        },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }
    : undefined;

const GameLoadingFallback: React.FC<{ onGoHome: () => void }> = ({ onGoHome }) => {
  const [showCard, setShowCard] = useState(false);
  const [showBackBtn, setShowBackBtn] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setShowCard(true), 220);
    const t2 = setTimeout(() => setShowBackBtn(true), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (!showCard) {
    return <View style={styles.screenHost} />;
  }

  return (
    <View style={styles.fallbackWrap}>
      <View style={styles.fallbackCard}>
        <ActivityIndicator size="large" color={COLORS.woodDark} />
        <Text style={styles.fallbackText}>Opening game...</Text>
        {showBackBtn && (
          <Pressable
            onPress={onGoHome}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            style={styles.fallbackHomeBtn}
          >
            <Text style={styles.fallbackHomeBtnText}>Back to Home</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const RootNavigator: React.FC = () => {
  const {
    activeGame,
    adventureTrailVisible,
    parentGateVisible,
    paywallVisible,
    starJarVisible,
    bedtimeReached,
    closeParentGate,
    onParentGatePassed,
    goHome,
  } = useApp();
  const [showLaunchAnim, setShowLaunchAnim] = useState(true);

  const handleLaunchComplete = useCallback(() => {
    setShowLaunchAnim(false);
  }, []);

  // Improve mobile browser feel: prevent pull-to-refresh bounce and accidental text selection
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = "Whit's World — Jungle Puzzles";
      document.body.style.overscrollBehavior = 'none';
      document.body.style.userSelect = 'none';
      document.body.style.webkitUserSelect = 'none';
      document.body.style.backgroundColor = '#EBF8E5';
      // Strip temporary cache-bust recovery param once mounted cleanly
      if (typeof window !== 'undefined' && window.location.search.includes('_wwr=')) {
        try {
          const u = new URL(window.location.href);
          u.searchParams.delete('_wwr');
          window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash);
        } catch {
          // Ignore URL API failures on older browsers
        }
      }
    }
  }, []);

  const renderScreen = () => {
    switch (activeGame) {
      case 'shape-sorter':
        return <ShapeSorterGame />;
      case 'jungle-jigsaw':
        return <JungleJigsawGame />;
      case 'bubble-pop':
        return <BubblePopGame />;
      case 'ball-pass':
        return <BallPassGame />;
      case 'animal-peekaboo':
        return <AnimalPeekabooGame />;
      case 'size-sorter':
        return <SizeSorterGame />;
      case 'baby-match':
        return <BabyMatchGame />;
      case 'jungle-music':
        return <JungleMusicGame />;
      case 'zoo-band':
        return <ZooBandGame />;
      case 'arctic-catch':
        return <ArcticCatchGame />;
      case 'jungle-picnic':
        return <JunglePicnicGame />;
      case 'zoo-coloring':
        return <ZooColoringGame />;
      case 'color-match':
        return <ColorSafariGame />;
      case 'number-count':
        return <CountingZooGame />;
      case 'letter-safari':
        return <LetterSafariGame />;
      case 'color-line-match':
        return <LineMatchGame initialTopic="colors" />;
      case 'number-line-match':
        return <LineMatchGame initialTopic="numbers" />;
      case 'letter-line-match':
        return <LineMatchGame initialTopic="letters" />;
      case 'trace-trail':
        return <TraceTrailGame />;
      case 'zoo-playground':
        return <ZooPlaygroundGame />;
      default:
        return adventureTrailVisible ? <WhitAdventureTrail /> : <HomeScreen />;
    }
  };

  const screenKey = activeGame ?? (adventureTrailVisible ? 'adventure' : 'home');

  const content = (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View key={screenKey} style={styles.screenHost}>
        <AppErrorBoundary
          resetKey={screenKey}
          onGoHome={activeGame || adventureTrailVisible ? goHome : undefined}
        >
          <Suspense fallback={<GameLoadingFallback onGoHome={goHome} />}>
            {renderScreen()}
          </Suspense>
        </AppErrorBoundary>
      </View>
      <AppErrorBoundary
        resetKey={`${parentGateVisible}-${paywallVisible}-${starJarVisible}-${bedtimeReached}`}
      >
        <Suspense fallback={null}>
          {parentGateVisible && (
            <ParentalGateModal
              visible={parentGateVisible}
              onClose={closeParentGate}
              onPassed={onParentGatePassed}
            />
          )}
          {paywallVisible && <PaywallModal />}
          {starJarVisible && <StarJarModal />}
          {bedtimeReached && <BedtimeModal />}
        </Suspense>
      </AppErrorBoundary>
    </SafeAreaView>
  );

  return (
    <View style={styles.appRoot}>
      {activeGame === 'ball-pass' || activeGame === 'arctic-catch' ? (
        <View
          style={[
            styles.ballPassRoot,
            activeGame === 'arctic-catch' && { backgroundColor: '#CBEBF7' },
          ]}
        >
          {content}
        </View>
      ) : (
        <JungleBackground variant={activeGame ? 'clearing' : 'home'}>
          {content}
        </JungleBackground>
      )}
      {showLaunchAnim && (
        <WhitLoadingScreen onComplete={handleLaunchComplete} />
      )}
    </View>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider initialMetrics={WEB_INITIAL_METRICS}>
        <AppProvider>
          <RootNavigator />
        </AppProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  appRoot: {
    flex: 1,
  },
  ballPassRoot: {
    flex: 1,
    backgroundColor: '#7DB55B',
  },
  safeArea: {
    flex: 1,
  },
  screenHost: {
    flex: 1,
  },
  fallbackWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  fallbackCard: {
    backgroundColor: 'rgba(255, 249, 236, 0.96)',
    borderRadius: 28,
    borderWidth: 3.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 7,
    paddingHorizontal: 28,
    paddingVertical: 22,
    alignItems: 'center',
    gap: 12,
  },
  fallbackText: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  fallbackHomeBtn: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#FFE066',
    borderWidth: 2.5,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 5,
  },
  fallbackHomeBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
});

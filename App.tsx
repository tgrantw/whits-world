import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import {
  Metrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';
import { BedtimeModal } from './src/components/BedtimeModal';
import { JungleBackground } from './src/components/JungleBackground';
import { ParentalGateModal } from './src/components/ParentalGateModal';
import { PaywallModal } from './src/components/PaywallModal';
import { StarJarModal } from './src/components/StarJarModal';
import { WhitAdventureTrail } from './src/components/WhitAdventureTrail';
import { WhitLoadingScreen } from './src/components/WhitLoadingScreen';
import { AppProvider, useApp } from './src/context/AppContext';
import { AnimalPeekabooGame } from './src/games/AnimalPeekabooGame';
import { ArcticCatchGame } from './src/games/ArcticCatchGame';
import { BabyMatchGame } from './src/games/BabyMatchGame';
import { BallPassGame } from './src/games/BallPassGame';
import { BubblePopGame } from './src/games/BubblePopGame';
import { ColorSafariGame } from './src/games/ColorSafariGame';
import { CountingZooGame } from './src/games/CountingZooGame';
import { JungleJigsawGame } from './src/games/JungleJigsawGame';
import { JungleMusicGame } from './src/games/JungleMusicGame';
import { JunglePicnicGame } from './src/games/JunglePicnicGame';
import { LetterSafariGame } from './src/games/LetterSafariGame';
import { LineMatchGame } from './src/games/LineMatchGame';
import { ShapeSafariGame } from './src/games/ShapeSafariGame';
import { ShapeSorterGame } from './src/games/ShapeSorterGame';
import { SizeSorterGame } from './src/games/SizeSorterGame';
import { TraceTrailGame } from './src/games/TraceTrailGame';
import { ZooBandGame } from './src/games/ZooBandGame';
import { ZooColoringGame } from './src/games/ZooColoringGame';
import { ZooPlaygroundGame } from './src/games/ZooPlaygroundGame';
import { HomeScreen } from './src/screens/HomeScreen';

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
      case 'shape-safari':
        return <ShapeSafariGame />;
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
          {renderScreen()}
        </AppErrorBoundary>
      </View>
      <AppErrorBoundary
        resetKey={`${parentGateVisible}-${paywallVisible}-${starJarVisible}-${bedtimeReached}`}
      >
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
});

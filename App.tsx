import React, { Suspense, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { JungleBackground } from './src/components/JungleBackground';
import { WhitLoadingScreen } from './src/components/WhitLoadingScreen';
import { AppProvider, useApp } from './src/context/AppContext';
import { HomeScreen } from './src/screens/HomeScreen';

// Route-level code splitting: keeps initial boot JS fast while SW warms all game chunks offline!
const AnimalPeekabooGame = React.lazy(() =>
  import('./src/games/AnimalPeekabooGame').then((m) => ({ default: m.AnimalPeekabooGame }))
);
const ArcticCatchGame = React.lazy(() =>
  import('./src/games/ArcticCatchGame').then((m) => ({ default: m.ArcticCatchGame }))
);
const BabyMatchGame = React.lazy(() =>
  import('./src/games/BabyMatchGame').then((m) => ({ default: m.BabyMatchGame }))
);
const BallPassGame = React.lazy(() =>
  import('./src/games/BallPassGame').then((m) => ({ default: m.BallPassGame }))
);
const BubblePopGame = React.lazy(() =>
  import('./src/games/BubblePopGame').then((m) => ({ default: m.BubblePopGame }))
);
const ColorSafariGame = React.lazy(() =>
  import('./src/games/ColorSafariGame').then((m) => ({ default: m.ColorSafariGame }))
);
const CountingZooGame = React.lazy(() =>
  import('./src/games/CountingZooGame').then((m) => ({ default: m.CountingZooGame }))
);
const JungleJigsawGame = React.lazy(() =>
  import('./src/games/JungleJigsawGame').then((m) => ({ default: m.JungleJigsawGame }))
);
const JungleMusicGame = React.lazy(() =>
  import('./src/games/JungleMusicGame').then((m) => ({ default: m.JungleMusicGame }))
);
const JunglePicnicGame = React.lazy(() =>
  import('./src/games/JunglePicnicGame').then((m) => ({ default: m.JunglePicnicGame }))
);
const LetterSafariGame = React.lazy(() =>
  import('./src/games/LetterSafariGame').then((m) => ({ default: m.LetterSafariGame }))
);
const LineMatchGame = React.lazy(() =>
  import('./src/games/LineMatchGame').then((m) => ({ default: m.LineMatchGame }))
);
const ShapeSorterGame = React.lazy(() =>
  import('./src/games/ShapeSorterGame').then((m) => ({ default: m.ShapeSorterGame }))
);
const SizeSorterGame = React.lazy(() =>
  import('./src/games/SizeSorterGame').then((m) => ({ default: m.SizeSorterGame }))
);
const TraceTrailGame = React.lazy(() =>
  import('./src/games/TraceTrailGame').then((m) => ({ default: m.TraceTrailGame }))
);
const ZooBandGame = React.lazy(() =>
  import('./src/games/ZooBandGame').then((m) => ({ default: m.ZooBandGame }))
);
const ZooColoringGame = React.lazy(() =>
  import('./src/games/ZooColoringGame').then((m) => ({ default: m.ZooColoringGame }))
);
const ZooPlaygroundGame = React.lazy(() =>
  import('./src/games/ZooPlaygroundGame').then((m) => ({ default: m.ZooPlaygroundGame }))
);

// Lazy-load secondary modals only when opened so initial boot parses zero modal code!
const ParentalGateModal = React.lazy(() =>
  import('./src/components/ParentalGateModal').then((m) => ({ default: m.ParentalGateModal }))
);
const PaywallModal = React.lazy(() =>
  import('./src/components/PaywallModal').then((m) => ({ default: m.PaywallModal }))
);
const StarJarModal = React.lazy(() =>
  import('./src/components/StarJarModal').then((m) => ({ default: m.StarJarModal }))
);
const BedtimeModal = React.lazy(() =>
  import('./src/components/BedtimeModal').then((m) => ({ default: m.BedtimeModal }))
);

const RootNavigator: React.FC = () => {
  const {
    activeGame,
    parentGateVisible,
    paywallVisible,
    starJarVisible,
    bedtimeReached,
    closeParentGate,
    onParentGatePassed,
  } = useApp();
  const [showLaunchAnim, setShowLaunchAnim] = useState(true);

  // Improve mobile browser feel: prevent pull-to-refresh bounce and accidental text selection
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = "Whit's World — Jungle Puzzles";
      document.body.style.overscrollBehavior = 'none';
      document.body.style.userSelect = 'none';
      document.body.style.webkitUserSelect = 'none';
      document.body.style.backgroundColor = '#EBF8E5';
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
        return <HomeScreen />;
    }
  };

  const content = (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View key={activeGame ?? 'home'} style={styles.screenHost}>
        <Suspense fallback={<View style={styles.screenHost} />}>
          {renderScreen()}
        </Suspense>
      </View>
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
        <WhitLoadingScreen onComplete={() => setShowLaunchAnim(false)} />
      )}
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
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

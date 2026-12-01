import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme';
import { StoryIcon } from './StorybookIcons';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  onGoHome?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  errorHint: string;
}

const CHUNK_RELOAD_KEY = 'ww_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 20000;

function formatErrorHint(err: unknown): string {
  if (!err) return '';
  const raw =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? `${err.name}: ${err.message}`
      : String(err);
  const compact = raw.replace(/\s+/g, ' ').trim();
  return compact.length > 96 ? `${compact.slice(0, 93)}...` : compact;
}

export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const msg =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? `${err.name} ${err.message}`
      : String(err);
  return /Loading module|ChunkLoadError|AsyncRequireError|did not finish registering|Requiring unknown module|Failed to load split bundle|Cannot import module|dynamically imported module|Importing a module script failed|Failed to fetch|Load failed/i.test(
    msg
  );
}

function clearCachesAndHardReload(bustCache: boolean): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const tasks: Promise<unknown>[] = [];

  if ('caches' in window && window.caches) {
    tasks.push(
      window.caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith('whits-world-'))
              .map((k) => window.caches.delete(k))
          )
        )
        .catch(() => {})
    );
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker) {
    tasks.push(
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => (reg ? reg.update().catch(() => {}) : undefined))
        .catch(() => {})
    );
  }

  Promise.all(tasks).finally(() => {
    if (bustCache) {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('_wwr', String(Date.now()));
        window.location.replace(u.toString());
        return;
      } catch {
        // Fallback to standard reload below
      }
    }
    window.location.reload();
  });
}

/**
 * Triggers at most one automatic cache-busted reload within a 20-second window when a
 * stale deployment causes a JS bundle error. Returns true if reload started.
 */
export function tryAutoReloadOnChunkError(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const last = parseInt(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0', 10);
    if (Number.isFinite(last) && Date.now() - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage unavailable (e.g. restricted private mode) -> do not risk reload loop
    return false;
  }
  clearCachesAndHardReload(true);
  return true;
}

/**
 * Wraps `React.lazy` dynamic imports with a quick transient retry and automatic
 * fresh-deploy recovery so a Vercel update while a tablet is on Home never leaves
 * the app stranded on a blank background.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine !== false) {
        // Brief single retry for transient tablet WiFi hiccups
        await new Promise((resolve) => setTimeout(resolve, 300));
        try {
          return await importer();
        } catch (secondErr) {
          if (isChunkLoadError(secondErr) && tryAutoReloadOnChunkError()) {
            // Keep Suspense visible briefly while the browser navigates to the fresh build
            return new Promise<{ default: T }>(() => {});
          }
          throw secondErr;
        }
      }
      throw firstErr;
    }
  });
}

/**
 * Storybook safety net: ensures no runtime or bundle error can ever unmount
 * the React tree into an empty green background on iPad / Android tablets.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    isChunkError: false,
    errorHint: '',
  };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
      errorHint: formatErrorHint(error),
    };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo): void {
    // Preserve clear console diagnostics for tablet Safari / Chrome remote inspection
    console.error('[AppErrorBoundary]', error, errorInfo?.componentStack);
    if (isChunkLoadError(error)) {
      tryAutoReloadOnChunkError();
    }
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, isChunkError: false, errorHint: '' });
    }
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, isChunkError: false, errorHint: '' });
  };

  handleGoHome = (): void => {
    this.setState({ hasError: false, isChunkError: false, errorHint: '' });
    this.props.onGoHome?.();
  };

  handleReload = (): void => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // Ignore storage errors
      }
      clearCachesAndHardReload(true);
      return;
    }
    this.handleRetry();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.wrap}>
        <View style={styles.card}>
          <View style={styles.iconBadge}>
            <StoryIcon name="sparkle" size={32} />
          </View>
          <Text style={styles.title}>
            {this.state.isChunkError
              ? 'Fresh Zoo Update Ready!'
              : 'Oops! Let’s Refresh the Zoo'}
          </Text>
          <Text style={styles.subtitle}>
            {this.state.isChunkError
              ? 'Tap below to load the latest version of Whit’s World.'
              : 'Something got tangled in the vines. Tap below to jump right back in!'}
          </Text>
          <View style={styles.actions}>
            {this.props.onGoHome && (
              <Pressable
                onPress={this.handleGoHome}
                accessibilityRole="button"
                accessibilityLabel="Back to Home"
                style={[styles.btn, styles.btnSecondary]}
              >
                <Text style={styles.btnText}>Back to Home</Text>
              </Pressable>
            )}
            <Pressable
              onPress={this.handleReload}
              accessibilityRole="button"
              accessibilityLabel="Reload Whit's World"
              style={[styles.btn, styles.btnPrimary]}
            >
              <Text style={styles.btnText}>Reload App</Text>
            </Pressable>
          </View>
          {Boolean(this.state.errorHint) && (
            <Text style={styles.errorHint} numberOfLines={2}>
              {this.state.errorHint}
            </Text>
          )}
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.cream,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 8,
    paddingHorizontal: 24,
    paddingVertical: 26,
    alignItems: 'center',
    shadowColor: '#2B1B0E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 8,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF0B8',
    borderWidth: 3,
    borderColor: COLORS.woodBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.woodDark,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  btn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.woodDark,
    borderBottomWidth: 6,
  },
  btnPrimary: {
    backgroundColor: '#FFE066',
  },
  btnSecondary: {
    backgroundColor: COLORS.woodPale,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.woodDark,
  },
  errorHint: {
    marginTop: 14,
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.inkMuted,
    opacity: 0.55,
    textAlign: 'center',
  },
});

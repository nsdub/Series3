import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.series3examprep',
  appName: 'Series 3 Exam Prep',
  webDir: 'dist',
  // The app's own dark ground, so nothing flashes white between the splash
  // and the first paint.
  backgroundColor: '#0B0915',
  ios: {
    contentInset: 'never',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: '#0B0915',
    },
    // Android draws the app edge to edge; light icons on the dark ground.
    SystemBars: {
      style: 'DARK',
      initialViewportFitValueHint: 'cover',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0915',
      overlaysWebView: true,
    },
  },
}

export default config

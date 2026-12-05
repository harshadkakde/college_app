import { MotionConfig } from 'motion/react';
import { PwaStatusBanner } from '@/components/common/PwaStatusBanner';
import { AuthProvider } from '@/hooks/useAuth';
import { ThemeProvider } from '@/hooks/useTheme';
import { AppRouter } from '@/routes/AppRouter';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <AppRouter />
          <PwaStatusBanner />
        </MotionConfig>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

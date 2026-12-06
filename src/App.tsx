import { MotionConfig } from 'motion/react';
import { PwaStatusBanner } from '@/components/common/PwaStatusBanner';
import { AuthProvider } from '@/hooks/useAuth';
import { DemoProvider } from '@/hooks/useDemo';
import { ThemeProvider } from '@/hooks/useTheme';
import { AppRouter } from '@/routes/AppRouter';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DemoProvider>
          <MotionConfig reducedMotion="user">
            <AppRouter />
            <PwaStatusBanner />
          </MotionConfig>
        </DemoProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

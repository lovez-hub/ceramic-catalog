import '@fontsource-variable/onest';
import '@fontsource-variable/playfair-display';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { Alert, Button, Center, MantineProvider, Stack } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { theme } from './theme';
import './global.css';

const root = createRoot(document.getElementById('root')!);

async function startApp() {
  try {
    const { worker } = await import('./mocks/browser');
    await worker.start({
      serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
      onUnhandledRequest: 'bypass',
    });

    root.render(
      <StrictMode>
        <MantineProvider theme={theme}>
          <Notifications position="bottom-right" />
          <App />
        </MantineProvider>
      </StrictMode>,
    );
  } catch {
    root.render(
      <MantineProvider theme={theme}>
        <Center mih="100dvh" p="md">
          <Stack align="start">
            <Alert color="red" title="Не удалось запустить API">
              Откройте приложение через localhost или по HTTPS в браузере с поддержкой service worker.
            </Alert>
            <Button onClick={startApp}>Повторить</Button>
          </Stack>
        </Center>
      </MantineProvider>,
    );
  }
}

void startApp();

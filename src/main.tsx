import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/600.css';
import '@fontsource/atkinson-hyperlegible-next/700.css';
import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startLatestVersion } from './update';

async function start() {
  await startLatestVersion().catch(console.error);
  const Root =
    import.meta.env.MODE === 'sample'
      ? (await import('./SampleApp')).SampleApp
      : (await import('./firebase/OnlineApp')).OnlineApp;
  // Ask the browser not to clear stored bookings when space runs low.
  navigator.storage?.persist?.().catch(() => {});
  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  );
}

void start();

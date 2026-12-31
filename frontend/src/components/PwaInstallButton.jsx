import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';

export default function PwaInstallButton() {
  const installPrompt = useRef(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const iosDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const handleInstallPrompt = (event) => {
      event.preventDefault();
      installPrompt.current = event;
      setCanInstall(true);
    };
    const handleInstalled = () => {
      installPrompt.current = null;
      setCanInstall(false);
      setIsInstalled(true);
    };
    const updateInstalledState = () => {
      setIsInstalled(standalone.matches || navigator.standalone === true);
    };

    setIsIos(iosDevice);
    updateInstalledState();
    standalone.addEventListener('change', updateInstalledState);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      standalone.removeEventListener('change', updateInstalledState);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  async function installApp() {
    if (!installPrompt.current) return;
    setError('');
    try {
      await installPrompt.current.prompt();
      const choice = await installPrompt.current.userChoice;
      if (choice.outcome === 'accepted') setIsInstalled(true);
      installPrompt.current = null;
      setCanInstall(false);
    } catch (installError) {
      console.error('Unable to open the app installation prompt:', installError);
      setError('Use your browser menu to install Tiny Tasks.');
    }
  }

  const buttonClass = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] px-2.5 text-sm font-semibold text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--card))] sm:px-3';

  if (isInstalled) return null;

  if (canInstall) {
    return (
      <div className="relative">
        <button type="button" onClick={installApp} className={buttonClass} aria-label="Install Tiny Tasks">
          <Download className="size-4" />
          <span className="sr-only sm:not-sr-only">Install</span>
        </button>
        {error && <p role="status" className="absolute right-0 top-full z-20 mt-2 w-56 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 text-xs shadow-lg">{error}</p>}
      </div>
    );
  }

  if (!isIos) return null;

  return (
    <details className="relative">
      <summary className={`${buttonClass} cursor-pointer list-none`} aria-label="How to install Tiny Tasks">
        <Download className="size-4" />
        <span className="sr-only sm:not-sr-only">Install</span>
      </summary>
      <p className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 text-xs leading-5 shadow-lg">
        In Safari, tap Share, then choose “Add to Home Screen.”
      </p>
    </details>
  );
}

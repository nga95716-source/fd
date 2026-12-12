import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import { MaterialIcon } from './MaterialIcon';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? 'min-h-[40px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-gutter-md py-gutter-xs font-label text-label-md hover:border-lime-accent transition-colors whitespace-nowrap shrink-0'
            : 'min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-4 py-2.5 font-label text-label-md hover:border-lime-accent transition-colors whitespace-nowrap'
        }
      >
        <MaterialIcon
          name="install_mobile"
          className="text-label-lg text-lime-accent"
        />
        <span>{isInstallable ? 'Install Android App' : 'Install App'}</span>
      </button>

      <AnimatePresence>
        {showGuide && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Install Forge app"
            variants={sheetBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setShowGuide(false)}
          >
            <motion.div
              variants={sheetPanelVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-xl sm:rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-primary">
                  Standalone Mobile App
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  Install Forge on Your Phone
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </header>

            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span className="font-headline text-title-md text-lime-accent">
                {isIOS ? 'iPhone / iPad (Safari)' : 'Android (Chrome)'}
              </span>
              {isIOS ? (
                <ol className="font-body text-body-md text-dark-on-surface-variant flex flex-col gap-2 list-decimal list-inside">
                  <li>
                    Tap the <strong className="text-dark-on-surface">Share</strong>{' '}
                    button in Safari.
                  </li>
                  <li>
                    Scroll down and tap{' '}
                    <strong className="text-dark-on-surface">
                      Add to Home Screen
                    </strong>
                    .
                  </li>
                </ol>
              ) : (
                <ol className="font-body text-body-md text-dark-on-surface-variant flex flex-col gap-2 list-decimal list-inside">
                  <li>
                    Open this app URL directly in{' '}
                    <strong className="text-dark-on-surface">
                      Chrome on Android
                    </strong>
                    .
                  </li>
                  <li>
                    Tap the <strong className="text-dark-on-surface">⋮ menu</strong>{' '}
                    and select{' '}
                    <strong className="text-dark-on-surface">
                      Install app
                    </strong>{' '}
                    or{' '}
                    <strong className="text-dark-on-surface">
                      Add to Home screen
                    </strong>
                    .
                  </li>
                  {!isAndroid && (
                    <li>
                      On desktop Chrome, click the install icon in the address
                      bar.
                    </li>
                  )}
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="min-h-[44px] w-full rounded-full bg-lime-accent text-on-lime-accent py-gutter-sm px-gutter-lg font-label text-label-lg"
            >
              Got It
            </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const keyButton = document.querySelector('[data-key-easter-egg]');
const keyMessage = document.querySelector('[data-key-message]');

if (keyButton && keyMessage) {
  const storageKey = 'hacklog-key-claimed';

  const showClaimedKey = (message) => {
    keyButton.dataset.claimed = 'true';
    keyButton.setAttribute('aria-pressed', 'true');
    keyButton.setAttribute('aria-label', 'You found the key');
    keyButton.textContent = '🗝️';
    keyMessage.textContent = message;
  };

  try {
    if (window.localStorage.getItem(storageKey) === 'true') {
      showClaimedKey('KEY CLAIMED');
    }
  } catch {
    // The key still works for this visit if browser storage is unavailable.
  }

  keyButton.addEventListener('click', () => {
    if (keyButton.dataset.claimed === 'true') {
      keyMessage.textContent = 'ALREADY CLAIMED';
      return;
    }

    showClaimedKey('YOU FOUND THE KEY!');
    try {
      window.localStorage.setItem(storageKey, 'true');
    } catch {
      // Keep the claimed state for the current page even without storage.
    }
  });
}

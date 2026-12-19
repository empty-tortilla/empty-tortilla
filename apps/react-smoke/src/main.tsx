import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { registerIcons } from '@empty-tortilla/core/icons';
import mdiStar from '@iconify-icons/mdi/star';

// Icons are bundled, never fetched: register the ones the page shows.
registerIcons({ 'mdi:star': mdiStar });

createRoot(document.getElementById('root')!).render(<App />);

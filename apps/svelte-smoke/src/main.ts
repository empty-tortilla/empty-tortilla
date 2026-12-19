import { mount } from 'svelte';
import App from './App.svelte';
import { registerIcons } from '@empty-tortilla/core/icons';
import mdiStar from '@iconify-icons/mdi/star';

// Icons are bundled, never fetched: register the ones the page shows.
registerIcons({ 'mdi:star': mdiStar });

mount(App, { target: document.getElementById('app')! });

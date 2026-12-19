import { createApp } from 'vue';
import App from './App.vue';
import { registerIcons } from '@empty-tortilla/core/icons';
import mdiStar from '@iconify-icons/mdi/star';

// Icons are bundled, never fetched: register the ones the page shows.
registerIcons({ 'mdi:star': mdiStar });

createApp(App).mount('#app');

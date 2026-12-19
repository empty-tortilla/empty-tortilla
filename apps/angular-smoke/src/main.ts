import { bootstrapApplication } from '@angular/platform-browser';
import { provideZonelessChangeDetection } from '@angular/core';
import { AppComponent } from './app/app.component';
import { registerIcons } from '@empty-tortilla/core/icons';
import mdiStar from '@iconify-icons/mdi/star';

// Icons are bundled, never fetched: register the ones the page shows.
registerIcons({ 'mdi:star': mdiStar });

bootstrapApplication(AppComponent, {
  providers: [provideZonelessChangeDetection()],
}).catch((err) => console.error(err));

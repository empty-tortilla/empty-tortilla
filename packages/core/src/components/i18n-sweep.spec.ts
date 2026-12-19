import { newSpecPage } from '@stencil/core/testing';
import { EmptyTortillaCalendar } from './form/calendar/calendar';
import { EmptyTortillaCarousel } from './display/carousel/carousel';
import { EmptyTortillaColorPicker } from './form/color-picker/color-picker';
import { EmptyTortillaCombobox } from './form/combobox/combobox';
import { EmptyTortillaPagination } from './interactive/pagination/pagination';
import { EmptyTortillaToastProvider } from './feedback/toast/toast-provider';
import { EmptyTortillaToast } from './feedback/toast/toast';
import { EmptyTortillaAlert } from './feedback/alert/alert';
import { EmptyTortillaResizableHandle } from './layout/resizable-panel/resizable-handle';
import { EmptyTortillaDataTablePrimitive } from './display/data-table-primitive/empty-tortilla-data-table-primitive';
import { EmptyTortillaCarouselSlide } from './display/carousel/carousel-slide';
import { EmptyTortillaAvatarGroup } from './display/avatar-group/avatar-group';
import { EmptyTortillaDataTable } from './display/data-table/empty-tortilla-data-table';
import { EmptyTortillaWatermark } from './display/watermark/watermark';
import { EmptyTortillaTimePicker } from './form/time-picker/time-picker';
import { EmptyTortillaRadioGroup } from './form/radio-group/radio-group';
import { EmptyTortillaFieldset } from './form/fieldset/fieldset';
import { EmptyTortillaInputOtp } from './form/input-otp/input-otp';
import { EmptyTortillaRating } from './form/rating/rating';
import { EmptyTortillaTagInput } from './form/tag-input/tag-input';
import { EmptyTortillaChip } from './display/chip/chip';
import { EmptyTortillaReorder } from './interactive/reorder/reorder';
import { EmptyTortillaReorderItem } from './interactive/reorder/reorder-item';
import { EmptyTortillaBlockUi } from './feedback/block-ui/block-ui';
import { EmptyTortillaInfiniteScroll } from './feedback/infinite-scroll/infinite-scroll';
import { EmptyTortillaSpinner } from './feedback/spinner/spinner';
import { EmptyTortillaTransfer } from './form/transfer/transfer';
import { EmptyTortillaListbox } from './form/listbox/listbox';
import { EmptyTortillaListboxOption } from './form/listbox/listbox-option';
import { EmptyTortillaForm } from './form/form/form';
import { EmptyTortillaSignaturePad } from './form/signature-pad/signature-pad';
import { EmptyTortillaField } from './form/field/field';
import { EmptyTortillaLabel } from './form/label/label';
import { EmptyTortillaRichText } from './form/rich-text/rich-text';
import { EmptyTortillaSidebar } from './navigation/sidebar/sidebar';
import { EmptyTortillaToolbar } from './interactive/toolbar/toolbar';
import { EmptyTortillaScheduler } from './display/scheduler/scheduler';
import { EmptyTortillaCommandPalette } from './overlay/command-palette/empty-tortilla-command-palette';
import { EmptyTortillaDialog } from './overlay/dialog/dialog';
import { EmptyTortillaFocusTrap } from './interactive/focus-trap/focus-trap';

/**
 * Every user-visible string in a component must be overridable, or the component is unusable
 * outside English — unlike CSS, a consumer has no hook to reach a literal inside a render.
 * `pnpm audit:i18n` catches a *new* hard-coded string; this file proves the props actually
 * reach the DOM, which the audit cannot tell by reading source.
 *
 * A component added with unreachable copy fails the audit; one whose label prop is declared but
 * never used fails here.
 */
const label = (root: Element, part: string) =>
  root.querySelector(`[data-part="${part}"]`)?.getAttribute('aria-label');

describe('i18n sweep — user-visible strings are overridable', () => {
  it('calendar: month navigation', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCalendar],
      html: `<empty-tortilla-calendar previous-month-label="Mois précédent" next-month-label="Mois suivant"></empty-tortilla-calendar>`,
    });
    expect(label(page.root!, 'previous-button')).toBe('Mois précédent');
    expect(label(page.root!, 'next-button')).toBe('Mois suivant');
  });

  it('carousel: controls and indicators', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCarousel, EmptyTortillaCarouselSlide],
      // The indicator group only renders once there are slides to indicate.
      html: `<empty-tortilla-carousel previous-slide-label="Précédent" next-slide-label="Suivant" indicators-label="Diapositives" role-description="carrousel" slide-role-description="diapositive">
               <empty-tortilla-carousel-slide>1</empty-tortilla-carousel-slide>
             </empty-tortilla-carousel>`,
    });
    await page.waitForChanges();
    const html = page.root!.innerHTML;
    expect(html).toContain('Précédent');
    expect(html).toContain('Suivant');
    expect(html).toContain('Diapositives');
    expect(html).toContain('aria-roledescription="carrousel"');
    expect(html).toContain('aria-roledescription="diapositive"');
  });

  it('color-picker: every slider and group', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaColorPicker],
      html: `<empty-tortilla-color-picker show-alpha saturation-label="Saturation" hue-label="Teinte" opacity-label="Opacité" hex-label="Valeur hex" swatches-label="Échantillons" swatches="#f00,#0f0"></empty-tortilla-color-picker>`,
    });
    const html = page.root!.innerHTML;
    for (const s of ['Teinte', 'Opacité', 'Valeur hex', 'Échantillons']) {
      expect(html).toContain(s);
    }
  });

  it('combobox: clear button and empty text', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCombobox],
      html: `<empty-tortilla-combobox clear-label="Effacer" empty-text="Aucune option" clearable></empty-tortilla-combobox>`,
    });
    (page.root as any).options = [];
    (page.root as any).value = 'x';
    await page.waitForChanges();
    expect(page.root!.innerHTML).toContain('Aucune option');
  });

  it('pagination: the nav landmark', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaPagination],
      html: `<empty-tortilla-pagination aria-label="Pagination des résultats" total-pages="3"></empty-tortilla-pagination>`,
    });
    expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe(
      'Pagination des résultats',
    );
  });

  it('toast-provider: the region landmark', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToastProvider],
      html: `<empty-tortilla-toast-provider region-label="Notifications système"></empty-tortilla-toast-provider>`,
    });
    expect(page.root!.innerHTML).toContain('Notifications système');
  });

  it('toast-provider: the dismiss button of a toast made with add()', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
      html: `<empty-tortilla-toast-provider close-label="Fermer"></empty-tortilla-toast-provider>`,
    });
    await (page.rootInstance as EmptyTortillaToastProvider).add({ heading: 'Enregistré' });
    await page.waitForChanges();
    expect(label(page.root!, 'close-button')).toBe('Fermer');
  });

  it('resizable-handle: the separator', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaResizableHandle],
      html: `<empty-tortilla-resizable-handle resize-label="Redimensionner"></empty-tortilla-resizable-handle>`,
    });
    expect(page.root!.innerHTML).toContain('Redimensionner');
  });

  // --- Strings the first scanner could not see: template literals,
  // ternaries and function arguments. Each is a `{token}` template or a plain prop now.

  it('carousel: slide names, indicator names and the autoplay toggle', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCarousel, EmptyTortillaCarouselSlide],
      html: `<empty-tortilla-carousel autoplay go-to-slide-label="Aller à la diapositive {index}" slide-position-label="{index} sur {total}" pause-autoplay-label="Mettre en pause" play-autoplay-label="Lancer">
               <empty-tortilla-carousel-slide>1</empty-tortilla-carousel-slide>
               <empty-tortilla-carousel-slide>2</empty-tortilla-carousel-slide>
             </empty-tortilla-carousel>`,
    });
    await page.waitForChanges();
    const html = page.root!.innerHTML;
    expect(html).toContain('Aller à la diapositive 2');
    expect(html).toContain('1 sur 2');
    expect(html).toMatch(/Mettre en pause|Lancer/);
  });

  it('avatar-group: the overflow indicator and heading', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaAvatarGroup],
      html: `<empty-tortilla-avatar-group max="1" overflow-label="+{count} de plus" overflow-heading="{count} de plus">
               <empty-tortilla-avatar name="A"></empty-tortilla-avatar>
               <empty-tortilla-avatar name="B"></empty-tortilla-avatar>
               <empty-tortilla-avatar name="C"></empty-tortilla-avatar>
             </empty-tortilla-avatar-group>`,
    });
    await page.waitForChanges();
    expect(page.root!.innerHTML).toContain('+2 de plus');
  });

  it('data-table: pagination footer and boolean cells', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaDataTable],
      html: `<empty-tortilla-data-table paginate page-size="1" previous-page-label="Précédent" next-page-label="Suivant" page-info-label="Page {page} sur {pages}" true-label="Oui" false-label="Non"></empty-tortilla-data-table>`,
    });
    (page.root as any).columns = [
      { key: 'name', header: 'Nom' },
      { key: 'active', header: 'Actif', type: 'boolean' },
    ];
    (page.root as any).data = [
      { name: 'Ada', active: true },
      { name: 'Grace', active: false },
    ];
    await page.waitForChanges();
    const html = page.root!.innerHTML;
    for (const s of ['Précédent', 'Suivant', 'Page 1 sur 2', 'Oui']) {
      expect(html).toContain(s);
    }
  });

  it('pagination: page button names', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaPagination],
      html: `<empty-tortilla-pagination page="1" total-pages="3" page-label="Aller à la page {page}"></empty-tortilla-pagination>`,
    });
    expect(page.root!.innerHTML).toContain('Aller à la page 2');
  });

  it('watermark: the announcement', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaWatermark],
      html: `<empty-tortilla-watermark text="BROUILLON" announce-label="Filigrane : {text}"></empty-tortilla-watermark>`,
    });
    expect(page.root!.innerHTML).toContain('Filigrane : BROUILLON');
  });

  it('time-picker: column headings', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaTimePicker],
      html: `<empty-tortilla-time-picker inline show-seconds hour-cycle="12" hour-label="Heure" minute-label="Minute" second-label="Seconde" period-label="Période"></empty-tortilla-time-picker>`,
    });
    await page.waitForChanges();
    const html = page.root!.innerHTML;
    for (const s of ['Heure', 'Minute', 'Seconde', 'Période']) {
      expect(html).toContain(s);
    }
  });

  it('radio-group: the error message', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaRadioGroup, EmptyTortillaFieldset],
      html: `<empty-tortilla-radio-group label="Taille" invalid error-text="Choisissez une taille"></empty-tortilla-radio-group>`,
    });
    expect(page.root!.innerHTML).toContain('Choisissez une taille');
  });

  it('combobox: the toggle button', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaCombobox],
      html: `<empty-tortilla-combobox open-label="Ouvrir les options"></empty-tortilla-combobox>`,
    });
    expect(page.root!.innerHTML).toContain('Ouvrir les options');
  });

  it('command-palette: the loading text and the selection announcement', async () => {
    const page = await newSpecPage({
      components: [
        EmptyTortillaCommandPalette,
        EmptyTortillaDialog,
        EmptyTortillaFocusTrap,
        EmptyTortillaListbox,
      ],
      html: `<empty-tortilla-command-palette loading default-open loading-text="Chargement…" selected-announcement="{label} sélectionné"></empty-tortilla-command-palette>`,
    });
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="loading"]')!.textContent).toContain('Chargement…');
    expect((page.root as any).selectedAnnouncement).toBe('{label} sélectionné');
  });

  it('color-picker: the saturation area value text', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaColorPicker],
      html: `<empty-tortilla-color-picker saturation-value-text="Saturation {saturation} %, luminosité {brightness} %"></empty-tortilla-color-picker>`,
    });
    expect(page.root!.innerHTML).toContain('luminosité');
  });

  it('input-otp: digit names', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaInputOtp],
      html: `<empty-tortilla-input-otp length="4" digit-label="Chiffre {index} sur {total}"></empty-tortilla-input-otp>`,
    });
    expect(page.root!.innerHTML).toContain('Chiffre 2 sur 4');
  });

  it('rating: the value text', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaRating],
      html: `<empty-tortilla-rating value="3" value-text="{value} étoiles sur {max}"></empty-tortilla-rating>`,
    });
    expect(page.root!.innerHTML).toContain('3 étoiles sur 5');
  });

  it('tag-input: the remove buttons', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaTagInput, EmptyTortillaChip],
      html: `<empty-tortilla-tag-input remove-tag-label="Retirer {tag}"></empty-tortilla-tag-input>`,
    });
    (page.root as any).value = ['bleu'];
    await page.waitForChanges();
    expect(page.root!.innerHTML).toContain('Retirer bleu');
  });

  it('data-table-primitive: the empty state', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaDataTablePrimitive],
      // The empty state is opt-in via `empty`, not inferred from having no rows.
      html: `<empty-tortilla-data-table-primitive empty empty-text="Aucune donnée"></empty-tortilla-data-table-primitive>`,
    });
    expect(page.root!.innerHTML).toContain('Aucune donnée');
  });

  it('reorder: list label, handle template and move announcement', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaReorder, EmptyTortillaReorderItem],
      html: `<empty-tortilla-reorder aria-label="Ordre" handle-label="Déplacer {item}" moved-label="{item} en position {position} sur {total}">
               <empty-tortilla-reorder-item value="a" label="Pomme"></empty-tortilla-reorder-item>
               <empty-tortilla-reorder-item value="b" label="Poire"></empty-tortilla-reorder-item>
             </empty-tortilla-reorder>`,
    });
    expect(page.root!.querySelector('[data-part="list"]')!.getAttribute('aria-label')).toBe(
      'Ordre',
    );
    expect(label(page.root!, 'handle')).toBe('Déplacer Pomme');
    const handle = page.root!.querySelector('[data-part="handle"]')!;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
      'Pomme en position 2 sur 2',
    );
  });

  it('block-ui: the announcement and the spinner label', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaBlockUi, EmptyTortillaSpinner],
      html: `<empty-tortilla-block-ui blocked label="Chargement"><p>x</p></empty-tortilla-block-ui>`,
    });
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Chargement');
    // The composed spinner says it by its text (no aria-label repeating it).
    expect(
      (page.root!.querySelector('empty-tortilla-spinner') as HTMLElement & { loadingLabel: string })
        .loadingLabel,
    ).toBe('Chargement');
  });

  it('infinite-scroll: button, loading, loaded and end strings', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaInfiniteScroll, EmptyTortillaSpinner],
      html: `<empty-tortilla-infinite-scroll load-more-label="Charger plus" loading-label="Chargement" loaded-label="Chargé" end-label="Fin"><ul></ul></empty-tortilla-infinite-scroll>`,
    });
    expect(page.root!.querySelector('[data-part="load-more"]')!.textContent).toBe('Charger plus');
    page.rootInstance.loading = true;
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Chargement');
    page.rootInstance.loading = false;
    await page.waitForChanges();
    // The end-of-load message is set a task later, once appended items can be counted.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Chargé');
    page.rootInstance.done = true;
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="end"]')!.textContent).toBe('Fin');
  });

  it('transfer: the orderable-target buttons', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaTransfer, EmptyTortillaListbox, EmptyTortillaListboxOption],
      html: `<empty-tortilla-transfer orderable-target move-up-label="Monter" move-down-label="Descendre">
               <empty-tortilla-listbox-option value="a" label="A"></empty-tortilla-listbox-option>
             </empty-tortilla-transfer>`,
    });
    expect(label(page.root!, 'move-up')).toBe('Monter');
    expect(label(page.root!, 'move-down')).toBe('Descendre');
  });

  it('form: summary heading, fallback message and busy announcement', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaForm, EmptyTortillaBlockUi, EmptyTortillaSpinner],
      html: `<empty-tortilla-form summary-label='{"one":"Un champ à corriger","other":"{count} champs à corriger"}' invalid-label="Champ invalide" busy-label="Envoi">
               <label for="mail">Courriel</label><input id="mail" name="mail" required />
             </empty-tortilla-form>`,
    });
    const form = page.root!.querySelector('form') as HTMLFormElement;
    // mock-doc has no constraint validation: stub the browser's verdict, as form.spec does.
    form.checkValidity = () => {
      page
        .root!.querySelector('#mail')!
        .dispatchEvent(new Event('invalid', { bubbles: true, cancelable: true }));
      return false;
    };
    await (page.root as any).validate();
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="summary-heading"]')!.textContent).toBe(
      'Un champ à corriger',
    );
    expect(page.root!.querySelector('[data-part="summary-link"]')!.textContent).toBe(
      'Courriel: Champ invalide',
    );
    (page.root as any).busy = true;
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('Envoi');
  });

  it('signature-pad: label, clear button and the empty state', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaSignaturePad, EmptyTortillaField, EmptyTortillaLabel],
      html: `<empty-tortilla-signature-pad label="Signez ici" clear-label="Effacer" empty-label="Vide"></empty-tortilla-signature-pad>`,
    });
    // The label is the composed field's.
    expect(
      page.root!.querySelector('[data-empty-tortilla-component-name="label"]')!.textContent,
    ).toBe('Signez ici');
    expect(label(page.root!, 'clear-button')).toBe('Effacer');
    expect(page.root!.querySelector('[id$="-state"]')!.textContent).toBe('Vide');
  });

  it('rich-text: the composed toolbar takes the label', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaRichText, EmptyTortillaToolbar],
      html: `<empty-tortilla-rich-text toolbar-label="Mise en forme"><button slot="toolbar" data-command="bold">G</button></empty-tortilla-rich-text>`,
    });
    await page.waitForChanges();
    expect(page.root!.querySelector('[role="toolbar"]')!.getAttribute('aria-label')).toBe(
      'Mise en forme',
    );
  });

  it('sidebar: landmark label and the toggle label', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaSidebar],
      html: `<empty-tortilla-sidebar aria-label="Navigation" toggle-label="Volet latéral"><a href="#">x</a></empty-tortilla-sidebar>`,
    });
    expect(page.root!.querySelector('aside')!.getAttribute('aria-label')).toBe('Navigation');
    expect(label(page.root!, 'toggle')).toBe('Volet latéral');
    (page.root as any).collapsed = true;
    await page.waitForChanges();
    expect(label(page.root!, 'toggle')).toBe('Volet latéral');
  });

  it('toolbar: the accessible name', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaToolbar],
      html: `<empty-tortilla-toolbar label="Outils"><button>a</button></empty-tortilla-toolbar>`,
    });
    expect(page.root!.querySelector('[role="toolbar"]')!.getAttribute('aria-label')).toBe('Outils');
  });

  it('scheduler: region, controls, all-day row and the move announcement', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaScheduler, EmptyTortillaToolbar],
      html: `<empty-tortilla-scheduler view="week" date="2026-04-15" movable label="Agenda" toolbar-label="Commandes" previous-label="Précédent" today-label="Aujourd'hui" next-label="Suivant" day-label="Jour" week-label="Semaine" month-label="Mois" all-day-label="Journée" event-label="{title} de {start} à {end}" multi-day-event-label="{title}, toute la journée, du {start} au {end}" moved-label="{title} déplacé au {start}"></empty-tortilla-scheduler>`,
    });
    let events = [
      { id: 'a', title: 'Revue', start: '2026-04-15T09:00', end: '2026-04-15T10:00' },
      { id: 'b', title: 'Séminaire', start: '2026-04-14', end: '2026-04-16' },
    ];
    (page.root as any).events = events;
    // The move is announced once applied.
    page.root!.addEventListener('emptyTortillaSchedulerEventMove', (e: any) => {
      const { event, start, end } = e.detail;
      events = events.map((ev) => (ev.id === event.id ? { ...ev, start, end } : ev));
      (page.root as any).events = events;
    });
    await page.waitForChanges();
    const text = (part: string) => page.root!.querySelector(`[data-part="${part}"]`)!.textContent;
    expect(page.root!.querySelector('[role="region"]')!.getAttribute('aria-label')).toBe('Agenda');
    expect(page.root!.querySelector('[role="toolbar"]')!.getAttribute('aria-label')).toBe(
      'Commandes',
    );
    expect(text('previous-button')).toBe('Précédent');
    expect(text('today-button')).toBe("Aujourd'hui");
    expect(text('next-button')).toBe('Suivant');
    expect(
      Array.from(page.root!.querySelectorAll('[data-part="view-button"]')).map(
        (b) => b.textContent,
      ),
    ).toEqual(['Jour', 'Semaine', 'Mois']);
    expect(text('all-day-label')).toBe('Journée');
    const event = page.root!.querySelector('[data-part="event"][data-event-id="a"]')!;
    expect(event.getAttribute('aria-label')).toBe('Revue de Apr 15, 9:00 AM à Apr 15, 10:00 AM');
    expect(
      page
        .root!.querySelector('[data-part="event"][data-event-id="b"]')!
        .getAttribute('aria-label'),
    ).toBe('Séminaire, toute la journée, du Apr 14 au Apr 16');
    // Space picks the event up; the arrows then move it.
    event.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await page.waitForChanges();
    event.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await page.waitForChanges();
    await page.waitForChanges();
    // Focus goes to the button in the new column: the move is its description.
    expect(text('move-note')).toBe('Revue déplacé au Apr 16, 9:00 AM');
  });
});

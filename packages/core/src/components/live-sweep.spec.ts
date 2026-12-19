import { newSpecPage } from '@stencil/core/testing';
import { EmptyTortillaAvatar } from './display/avatar/avatar';
import { EmptyTortillaBackgroundImage } from './display/background-image/background-image';
import { EmptyTortillaCarousel } from './display/carousel/carousel';
import { EmptyTortillaChip } from './display/chip/chip';
import { EmptyTortillaDataTable } from './display/data-table/empty-tortilla-data-table';
import { EmptyTortillaDataTablePrimitive } from './display/data-table-primitive/empty-tortilla-data-table-primitive';
import { EmptyTortillaEmptyState } from './display/empty-state/empty-state';
import { EmptyTortillaFigure } from './display/figure/figure';
import { EmptyTortillaImage } from './display/image/image';
import { EmptyTortillaScheduler } from './display/scheduler/scheduler';
import { EmptyTortillaScrollArea } from './display/scroll-area/scroll-area';
import { EmptyTortillaStatus } from './display/status/status';
import { EmptyTortillaStopwatch } from './display/stopwatch/stopwatch';
import { EmptyTortillaTimer } from './display/timer/timer';
import { EmptyTortillaTreeItem } from './display/tree/tree-item';
import { EmptyTortillaTree } from './display/tree/tree';
import { EmptyTortillaActionBar } from './feedback/action-bar/action-bar';
import { EmptyTortillaAlert } from './feedback/alert/alert';
import { EmptyTortillaBlockUi } from './feedback/block-ui/block-ui';
import { EmptyTortillaChatScroller } from './feedback/chat-scroller/chat-scroller';
import { EmptyTortillaInfiniteScroll } from './feedback/infinite-scroll/infinite-scroll';
import { EmptyTortillaPullToRefresh } from './feedback/pull-to-refresh/pull-to-refresh';
import { EmptyTortillaSkeleton } from './feedback/skeleton/skeleton';
import { EmptyTortillaSpinner } from './feedback/spinner/spinner';
import { EmptyTortillaToastProvider } from './feedback/toast/toast-provider';
import { EmptyTortillaToast } from './feedback/toast/toast';
import { EmptyTortillaAutocomplete } from './form/autocomplete/autocomplete';
import { EmptyTortillaCalendar } from './form/calendar/calendar';
import { EmptyTortillaCascader } from './form/cascader/cascader';
import { EmptyTortillaChatComposer } from './form/chat-composer/chat-composer';
import { EmptyTortillaCheckbox } from './form/checkbox/checkbox';
import { EmptyTortillaCheckboxGroup } from './form/checkbox-group/checkbox-group';
import { EmptyTortillaColorPicker } from './form/color-picker/color-picker';
import { EmptyTortillaCombobox } from './form/combobox/combobox';
import { EmptyTortillaDatePicker } from './form/date-picker/date-picker';
import { EmptyTortillaDateTimePicker } from './form/date-time-picker/date-time-picker';
import { EmptyTortillaEditable } from './form/editable/editable';
import { EmptyTortillaField } from './form/field/field';
import { EmptyTortillaFieldset } from './form/fieldset/fieldset';
import { EmptyTortillaFileUpload } from './form/file-upload/file-upload';
import { EmptyTortillaForm } from './form/form/form';
import { EmptyTortillaImageCropper } from './form/image-cropper/image-cropper';
import { EmptyTortillaInputMask } from './form/input-mask/input-mask';
import { EmptyTortillaInputOtp } from './form/input-otp/input-otp';
import { EmptyTortillaLabel } from './form/label/label';
import { EmptyTortillaListboxOption } from './form/listbox/listbox-option';
import { EmptyTortillaListbox } from './form/listbox/listbox';
import { EmptyTortillaMention } from './form/mention/mention';
import { EmptyTortillaNumberField } from './form/number-field/number-field';
import { EmptyTortillaPasswordInput } from './form/password-input/password-input';
import { EmptyTortillaRadioGroup } from './form/radio-group/radio-group';
import { EmptyTortillaRating } from './form/rating/rating';
import { EmptyTortillaRichText } from './form/rich-text/rich-text';
import { EmptyTortillaSelect } from './form/select/select';
import { EmptyTortillaSignaturePad } from './form/signature-pad/signature-pad';
import { EmptyTortillaSlider } from './form/slider/slider';
import { EmptyTortillaTagInput } from './form/tag-input/tag-input';
import { EmptyTortillaTextField } from './form/text-field/text-field';
import { EmptyTortillaTextarea } from './form/textarea/textarea';
import { EmptyTortillaTimePicker } from './form/time-picker/time-picker';
import { EmptyTortillaToggleGroupItem } from './form/toggle-group/empty-tortilla-toggle-group-item';
import { EmptyTortillaToggleGroup } from './form/toggle-group/empty-tortilla-toggle-group';
import { EmptyTortillaTransfer } from './form/transfer/transfer';
import { EmptyTortillaButton } from './interactive/button/button';
import { EmptyTortillaCopyButton } from './interactive/copy-button/copy-button';
import { EmptyTortillaFocusTrap } from './interactive/focus-trap/focus-trap';
import { EmptyTortillaReorder } from './interactive/reorder/reorder';
import { EmptyTortillaToggle } from './interactive/toggle/toggle';
import { EmptyTortillaToolbar } from './interactive/toolbar/toolbar';
import { EmptyTortillaAspectRatio } from './layout/aspect-ratio/aspect-ratio';
import { EmptyTortillaMenuItem } from './navigation/menu/menu-item';
import { EmptyTortillaMenu } from './navigation/menu/menu';
import { EmptyTortillaCommandPalette } from './overlay/command-palette/empty-tortilla-command-palette';
import { EmptyTortillaDialog } from './overlay/dialog/dialog';
import { EmptyTortillaDropdownMenu } from './overlay/dropdown-menu/dropdown-menu';
import { EmptyTortillaFloatingPanel } from './overlay/floating-panel/floating-panel';
import { EmptyTortillaPopover } from './overlay/popover/popover';
import { EmptyTortillaTour } from './overlay/tour/tour';

/**
 * Every live region's urgency is a prop (`utils/live.ts`): `pnpm audit:live` checks the source,
 * this file proves it at run time. Each component that has `live` / `*Live` props is rendered
 * with all of them set to one mode — then every live region it puts on the page, including
 * those of the library components it renders inside itself, must carry that mode. A prop
 * declared but not wired, or not passed on to an inner component, fails here.
 *
 * Regions hidden from assistive tech (`hidden`, `aria-hidden`) are skipped: those are the
 * inner regions the audit lets through with a `live-not-forwarded:` reason.
 */
/** The component's live regions a screen reader can reach. */
/**
 * An announcer's lanes (`utils/announcer.ts`): one polite, one assertive, fixed by design so no
 * reader has to follow a region changing its urgency. The prop picks the lane each
 * announcement goes to (covered per component: alert, toast, chat-scroller, form specs).
 */
function lanes(root: Element): Element[] {
  return [...root.querySelectorAll('[data-lane]')];
}

/**
 * A region that is off by design because its component speaks through an announcer instead
 * (the chat log, `quietLiveRole`): what the prop sets is the announcer's lane.
 */
const quiet = (el: Element) => {
  if (el.getAttribute('aria-live') !== 'off') return false;
  // Any component around it (a composed scroll-area sits between the log and its chat).
  for (let up = el.parentElement; up; up = up.parentElement)
    if (up.hasAttribute('data-empty-tortilla-component-name') && up.querySelector('[data-lane]'))
      return true;
  return false;
};

function regions(root: Element): Element[] {
  return [...root.querySelectorAll('[aria-live]')].filter(
    (el) =>
      !el.closest('[hidden], [aria-hidden="true"]') && !el.hasAttribute('data-lane') && !quiet(el),
  );
}

type Case = { tag: string; props: string[]; attrs: string; components: unknown[] };
const CASES: Case[] = [
  {
    tag: 'empty-tortilla-avatar',
    props: ['live'],
    attrs: `src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" show-skeleton name="Ada Lovelace"`,
    components: [EmptyTortillaAvatar, EmptyTortillaImage, EmptyTortillaSkeleton],
  },
  {
    tag: 'empty-tortilla-background-image',
    props: ['live'],
    attrs: `src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" show-skeleton`,
    components: [EmptyTortillaBackgroundImage, EmptyTortillaSkeleton],
  },
  {
    tag: 'empty-tortilla-carousel',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaCarousel],
  },
  {
    tag: 'empty-tortilla-data-table',
    props: ['resultsLive', 'selectionLive', 'reorderLive'],
    attrs: `label="Users" filterable paginate selection-mode="multiple" reorderable`,
    components: [
      EmptyTortillaDataTable,
      EmptyTortillaDataTablePrimitive,
      EmptyTortillaDropdownMenu,
      EmptyTortillaMenu,
      EmptyTortillaMenuItem,
      EmptyTortillaPopover,
    ],
  },
  {
    tag: 'empty-tortilla-empty-state',
    props: ['live'],
    attrs: `heading="No results"`,
    components: [EmptyTortillaEmptyState],
  },
  {
    tag: 'empty-tortilla-figure',
    props: ['loadingLive', 'emptyLive'],
    attrs: `loading`,
    components: [
      EmptyTortillaAspectRatio,
      EmptyTortillaEmptyState,
      EmptyTortillaFigure,
      EmptyTortillaSpinner,
    ],
  },
  {
    tag: 'empty-tortilla-figure',
    props: ['loadingLive', 'emptyLive'],
    attrs: `empty`,
    components: [
      EmptyTortillaAspectRatio,
      EmptyTortillaEmptyState,
      EmptyTortillaFigure,
      EmptyTortillaSpinner,
    ],
  },
  {
    tag: 'empty-tortilla-image',
    props: ['live'],
    attrs: `src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" show-skeleton alt="x"`,
    components: [EmptyTortillaImage, EmptyTortillaSkeleton],
  },
  {
    tag: 'empty-tortilla-scheduler',
    props: ['live', 'titleLive'],
    attrs: ``,
    components: [EmptyTortillaCalendar, EmptyTortillaScheduler, EmptyTortillaToolbar],
  },
  {
    tag: 'empty-tortilla-status',
    props: ['live'],
    attrs: `status="online"`,
    components: [EmptyTortillaStatus],
  },
  {
    tag: 'empty-tortilla-stopwatch',
    props: ['live', 'faceLive'],
    attrs: ``,
    components: [EmptyTortillaStopwatch],
  },
  {
    tag: 'empty-tortilla-timer',
    props: ['live', 'faceLive'],
    attrs: ``,
    components: [EmptyTortillaTimer],
  },
  {
    tag: 'empty-tortilla-action-bar',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaActionBar, EmptyTortillaToolbar],
  },
  {
    tag: 'empty-tortilla-alert',
    props: ['live'],
    attrs: `heading="Saved"`,
    components: [EmptyTortillaAlert],
  },
  {
    tag: 'empty-tortilla-block-ui',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaBlockUi, EmptyTortillaSpinner],
  },
  {
    tag: 'empty-tortilla-chat-scroller',
    props: ['live', 'logLive'],
    attrs: ``,
    components: [EmptyTortillaChatScroller, EmptyTortillaScrollArea],
  },
  {
    tag: 'empty-tortilla-infinite-scroll',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaInfiniteScroll, EmptyTortillaSpinner],
  },
  {
    tag: 'empty-tortilla-pull-to-refresh',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaPullToRefresh],
  },
  {
    tag: 'empty-tortilla-skeleton',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaSkeleton],
  },
  { tag: 'empty-tortilla-spinner', props: ['live'], attrs: ``, components: [EmptyTortillaSpinner] },
  {
    tag: 'empty-tortilla-toast-provider',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaAlert, EmptyTortillaToast, EmptyTortillaToastProvider],
  },
  {
    tag: 'empty-tortilla-toast',
    props: ['live'],
    attrs: `toast-id="t1" heading="Saved"`,
    components: [EmptyTortillaAlert, EmptyTortillaToast],
  },
  {
    tag: 'empty-tortilla-autocomplete',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaAutocomplete,
      EmptyTortillaChip,
      EmptyTortillaCombobox,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ],
  },
  {
    tag: 'empty-tortilla-calendar',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaCalendar],
  },
  {
    tag: 'empty-tortilla-cascader',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaCascader,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaListboxOption,
      EmptyTortillaPopover,
      EmptyTortillaTree,
      EmptyTortillaTreeItem,
    ],
  },
  {
    tag: 'empty-tortilla-chat-composer',
    props: ['limitLive', 'sendLive', 'errorLive', 'mentionLive', 'attachmentLive', 'linkLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaButton,
      EmptyTortillaChatComposer,
      EmptyTortillaChip,
      EmptyTortillaField,
      EmptyTortillaFileUpload,
      EmptyTortillaLabel,
      EmptyTortillaRichText,
      EmptyTortillaTextField,
      EmptyTortillaTextarea,
      EmptyTortillaToolbar,
    ],
  },
  {
    tag: 'empty-tortilla-checkbox',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaCheckbox, EmptyTortillaField, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-checkbox-group',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaCheckboxGroup, EmptyTortillaFieldset, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-color-picker',
    props: ['errorLive', 'statusLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaColorPicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaSlider,
      EmptyTortillaToggle,
      EmptyTortillaToggleGroup,
      EmptyTortillaToggleGroupItem,
    ],
  },
  {
    tag: 'empty-tortilla-combobox',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaChip,
      EmptyTortillaCombobox,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
    ],
  },
  {
    tag: 'empty-tortilla-date-picker',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaCalendar,
      EmptyTortillaDatePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
      EmptyTortillaTimePicker,
    ],
  },
  {
    tag: 'empty-tortilla-date-time-picker',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaCalendar,
      EmptyTortillaDatePicker,
      EmptyTortillaDateTimePicker,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
      EmptyTortillaTimePicker,
    ],
  },
  {
    tag: 'empty-tortilla-editable',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaEditable, EmptyTortillaField, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-field',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-fieldset',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaFieldset, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-file-upload',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaChip,
      EmptyTortillaField,
      EmptyTortillaFileUpload,
      EmptyTortillaLabel,
    ],
  },
  {
    tag: 'empty-tortilla-form',
    props: ['summaryLive', 'busyLive'],
    attrs: ``,
    components: [EmptyTortillaBlockUi, EmptyTortillaForm, EmptyTortillaSpinner],
  },
  {
    tag: 'empty-tortilla-image-cropper',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaImageCropper, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-input-mask',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaField,
      EmptyTortillaInputMask,
      EmptyTortillaLabel,
      EmptyTortillaTextField,
    ],
  },
  {
    tag: 'empty-tortilla-input-otp',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaInputOtp, EmptyTortillaLabel],
  },
  {
    tag: 'empty-tortilla-mention',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaLabel, EmptyTortillaMention],
  },
  {
    tag: 'empty-tortilla-number-field',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaNumberField,
      EmptyTortillaTextField,
    ],
  },
  {
    tag: 'empty-tortilla-password-input',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaButton,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaPasswordInput,
      EmptyTortillaTextField,
    ],
  },
  {
    tag: 'empty-tortilla-radio-group',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaFieldset, EmptyTortillaLabel, EmptyTortillaRadioGroup],
  },
  {
    tag: 'empty-tortilla-rating',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaLabel, EmptyTortillaRating],
  },
  {
    tag: 'empty-tortilla-rich-text',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaRichText,
      EmptyTortillaToolbar,
    ],
  },
  {
    tag: 'empty-tortilla-select',
    props: ['errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaCheckbox,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
      EmptyTortillaSelect,
    ],
  },
  {
    tag: 'empty-tortilla-signature-pad',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaLabel, EmptyTortillaSignaturePad],
  },
  {
    tag: 'empty-tortilla-tag-input',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaChip, EmptyTortillaField, EmptyTortillaLabel, EmptyTortillaTagInput],
  },
  {
    tag: 'empty-tortilla-text-field',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [EmptyTortillaField, EmptyTortillaLabel, EmptyTortillaTextField],
  },
  {
    tag: 'empty-tortilla-textarea',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaTextField,
      EmptyTortillaTextarea,
    ],
  },
  {
    tag: 'empty-tortilla-time-picker',
    props: ['live', 'errorLive'],
    attrs: `label="Field" invalid error-text="Required"`,
    components: [
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaPopover,
      EmptyTortillaTimePicker,
    ],
  },
  {
    tag: 'empty-tortilla-transfer',
    props: ['live'],
    attrs: ``,
    components: [
      EmptyTortillaCheckbox,
      EmptyTortillaField,
      EmptyTortillaLabel,
      EmptyTortillaListbox,
      EmptyTortillaListboxOption,
      EmptyTortillaTransfer,
    ],
  },
  {
    tag: 'empty-tortilla-copy-button',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaButton, EmptyTortillaCopyButton],
  },
  { tag: 'empty-tortilla-reorder', props: ['live'], attrs: ``, components: [EmptyTortillaReorder] },
  {
    tag: 'empty-tortilla-command-palette',
    props: ['live', 'emptyLive'],
    attrs: `label="Commands" open`,
    components: [
      EmptyTortillaCommandPalette,
      EmptyTortillaDialog,
      EmptyTortillaFocusTrap,
      EmptyTortillaListbox,
    ],
  },
  {
    tag: 'empty-tortilla-floating-panel',
    props: ['live'],
    attrs: `open label="Panel"`,
    components: [EmptyTortillaDialog, EmptyTortillaFloatingPanel, EmptyTortillaFocusTrap],
  },
  {
    tag: 'empty-tortilla-tour',
    props: ['live'],
    attrs: ``,
    components: [EmptyTortillaPopover, EmptyTortillaTour],
  },
];

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe('live sweep — every live region takes its urgency from a prop', () => {
  for (const { tag, props, attrs, components } of CASES) {
    const label = `${tag.replace('empty-tortilla-', '')}${attrs ? ` (${attrs.slice(0, 40)})` : ''}`;

    it(`${label}: every region speaks as set, assertive or off`, async () => {
      for (const mode of ['assertive', 'off'] as const) {
        const set = props.map((p) => `${kebab(p)}="${mode}"`).join(' ');
        const page = await newSpecPage({
          components,
          html: `<${tag} ${set} ${attrs}></${tag}>`,
        });
        const found = regions(page.root!);
        const own = lanes(page.root!);
        if (mode === 'assertive') expect(found.length + own.length).toBeGreaterThan(0);
        // Each announcer has exactly its two fixed lanes, whatever the prop says.
        for (let i = 0; i < own.length; i += 2)
          expect(own.slice(i, i + 2).map((l) => l.getAttribute('aria-live'))).toEqual([
            'polite',
            'assertive',
          ]);
        for (const el of found)
          expect(
            `${el.getAttribute('data-part') ?? el.tagName}: ${el.getAttribute('aria-live')}`,
          ).toBe(`${el.getAttribute('data-part') ?? el.tagName}: ${mode}`);
        // Off is silent: an alert role would still be announced on insertion.
        if (mode === 'off')
          expect(found.filter((el) => el.getAttribute('role') === 'alert')).toEqual([]);
      }
    });
  }
});

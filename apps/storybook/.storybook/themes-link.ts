// A link to the ready-made themes (css-themes.empty-tortilla.com) in Storybook's toolbar,
// beside the version switcher: there for stories and for docs pages alike.
import { createElement as h } from 'react';
import { addons, types } from 'storybook/manager-api';
import { Button } from 'storybook/internal/components';
import { PaintBrushIcon } from '@storybook/icons';
import { THEMES_URL } from './themes';

addons.register('empty-tortilla/themes', () => {
  addons.add('empty-tortilla/themes/link', {
    type: types.TOOLEXTRA,
    title: 'Themes',
    // No `match`: as the version switcher, it is there in both views.
    render: () =>
      h(
        Button,
        {
          asChild: true,
          variant: 'ghost',
          size: 'small',
          padding: 'small',
          // The name, and the tooltip, say what "Themes" leads to.
          ariaLabel: 'Ready-made CSS themes (opens in a new tab)',
        },
        h(
          'a',
          { href: THEMES_URL, target: '_blank', rel: 'noopener' },
          h(PaintBrushIcon),
          'Themes',
        ),
      ),
  });
});

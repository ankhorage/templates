import { expect, test } from 'bun:test';

import { createAnkhAuthoringConfiguration } from '../src/authoring';

test('composes theme and screen registry routes without unrelated selected-screen context', () => {
  const authored = createAnkhAuthoringConfiguration({
    screenRegistry: {
      home: { id: 'home', name: 'Home', root: { id: 'home-root', props: {}, type: 'View' } },
    },
    statePaths: {
      screenRegistry: ['authoring', 'screens'],
      theme: ['authoring', 'theme'],
    },
    theme: {
      dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
      id: 'default',
      light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
      name: 'Default',
    },
  });

  expect(authored.screens.screens).toMatchObject({ id: 'ankh-screens', type: 'Screen' });
  expect(authored.screens.theme).toMatchObject({ id: 'ankh-theme', type: 'Screen' });
  expect(authored.screens['screen-detail']).toBeUndefined();
  expect(authored.routes.find(({ id }) => id === 'screens')?.availability).toBe('manifest-ready');
  expect(authored.routes.find(({ id }) => id === 'screen-detail')).toEqual({
    availability: 'unavailable',
    id: 'screen-detail',
    pathname: '/ankh/screens/:screenId',
    reason:
      'The owner has not supplied selected screen metadata and screen requirements with Runtime state paths.',
  });
});

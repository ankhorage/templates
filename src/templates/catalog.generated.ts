import createAppManifest0 from './categories/books-reading/reader/createAppManifest';
import createAppManifest1 from './categories/business-productivity/acquisition/createAppManifest';
import createAppManifest2 from './categories/business-productivity/urban-water-monitor/createAppManifest';
import createAppManifest3 from './categories/education-learning/sharkprey/createAppManifest';
import createAppManifest4 from './categories/food-drink/nutriflow/createAppManifest';
import createAppManifest5 from './categories/games/grossmeister/createAppManifest';
import createAppManifest6 from './categories/lifestyle/stillpath/createAppManifest';
import createAppManifest7 from './categories/social-community/chat/createAppManifest';
import createAppManifest8 from './categories/social-community/social-media-manager/createAppManifest';
import createAppManifest9 from './categories/utilities-tools/minimal-application/createAppManifest';

import type { TemplateDefinition } from './catalog';

export const TEMPLATE_DEFINITIONS: readonly TemplateDefinition[] = [
  {
    category: 'books_reading',
    slug: 'reader',
    sourceRoot: 'src/templates/categories/books-reading/reader',
    createAppManifest: createAppManifest0,
  },
  {
    category: 'business_productivity',
    slug: 'acquisition',
    sourceRoot: 'src/templates/categories/business-productivity/acquisition',
    createAppManifest: createAppManifest1,
  },
  {
    category: 'business_productivity',
    slug: 'urban-water-monitor',
    sourceRoot: 'src/templates/categories/business-productivity/urban-water-monitor',
    createAppManifest: createAppManifest2,
  },
  {
    category: 'education_learning',
    slug: 'sharkprey',
    sourceRoot: 'src/templates/categories/education-learning/sharkprey',
    createAppManifest: createAppManifest3,
  },
  {
    category: 'food_drink',
    slug: 'nutriflow',
    sourceRoot: 'src/templates/categories/food-drink/nutriflow',
    createAppManifest: createAppManifest4,
  },
  {
    category: 'games',
    slug: 'grossmeister',
    sourceRoot: 'src/templates/categories/games/grossmeister',
    createAppManifest: createAppManifest5,
  },
  {
    category: 'lifestyle',
    slug: 'stillpath',
    sourceRoot: 'src/templates/categories/lifestyle/stillpath',
    createAppManifest: createAppManifest6,
  },
  {
    category: 'social_community',
    slug: 'chat',
    sourceRoot: 'src/templates/categories/social-community/chat',
    createAppManifest: createAppManifest7,
  },
  {
    category: 'social_community',
    slug: 'social-media-manager',
    sourceRoot: 'src/templates/categories/social-community/social-media-manager',
    createAppManifest: createAppManifest8,
  },
  {
    category: 'utilities_tools',
    slug: 'minimal-application',
    sourceRoot: 'src/templates/categories/utilities-tools/minimal-application',
    createAppManifest: createAppManifest9,
  },
];

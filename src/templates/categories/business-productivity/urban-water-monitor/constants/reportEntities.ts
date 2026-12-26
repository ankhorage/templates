import createUwmEntity from '../utils/createUwmEntity.js';

/**
 * Private working reports and their public copies. Publishing copies reviewed text into its own
 * collection because a declared operation cannot restrict rows; withdrawing deletes only the copy.
 */
export const REPORT_ENTITIES = [
  createUwmEntity({
    resource: 'report',
    table: 'reports',
    required: { title: 'text', body: 'text', status: 'text', audience_role: 'text' },
    optional: { campaign_id: 'uuid', author: 'text' },
    defaults: { status: 'draft', audience_role: 'research_team' },
    choices: {
      status: ['draft', 'in_review', 'approved'],
      audience_role: [
        'research_team',
        'municipality',
        'operator',
        'regulator',
        'ngo',
        'citizen_scientist',
      ],
    },
    references: { campaign_id: 'uwm_campaigns' },
    updatable: ['title', 'body', 'status', 'audience_role'],
  }),
  createUwmEntity({
    resource: 'published_report',
    table: 'published_reports',
    required: { report_id: 'uuid', title: 'text', body: 'text', published_at: 'datetime' },
    references: { report_id: 'uwm_reports' },
    published: true,
    removable: true,
  }),
] as const;

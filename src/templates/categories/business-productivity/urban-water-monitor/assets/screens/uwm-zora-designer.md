---
{
  'assets':
    {
      'bundlePath': null,
      'status': 'not-applicable',
      'entries':
        [
          {
            'id': 'uwm-approved-logo-reference',
            'path': 'uwm-approved-logo-reference.png',
            'role': 'design-reference-lockup',
            'provenance': 'derived from owner-approved Urban Water Monitor Logo Concept.png; not a runtime catalog asset',
          },
          {
            'id': 'uwm-approved-mark-reference',
            'path': 'uwm-approved-mark-reference.png',
            'role': 'design-reference-mark',
            'provenance': 'derived from owner-approved Urban Water Monitor Logo Concept.png; not a runtime catalog asset',
          },
          {
            'id': 'uwm-approved-app-icon-reference',
            'path': 'uwm-approved-app-icon-reference.png',
            'role': 'design-reference-app-icon',
            'provenance': 'derived from owner-approved Urban Water Monitor Logo Concept.png; not a runtime catalog asset',
          },
        ],
    },
  'audit':
    {
      'applicableWeight': null,
      'assessedWeight': null,
      'confidence': { 'label': null, 'value': null },
      'coverage': null,
      'findings': [],
      'notAssessable': [],
      'passedRules': [],
      'possibleRange': { 'lower': null, 'upper': null },
      'releaseGate': 'not-assessable',
      'releaseGateCriteria': [],
      'risks': [],
      'rounding': 'half-up',
      'ruleResults': [],
      'score': null,
      'status': 'not-run',
    },
  'components':
    {
      'recipeDecisions':
        {
          'navigation': 'mobile bottom tabs; tablet rail; desktop grouped sidebar',
          'evidence': 'state pill plus explicit provenance copy',
        },
      'stateRequirements':
        [
          'loading',
          'empty',
          'error',
          'permission-restricted',
          'measured',
          'modelled',
          'missing',
          'unverified',
        ],
    },
  'config':
    {
      'category': { 'value': 'business_productivity', 'origin': 'project' },
      'intent':
        {
          'value': 'Professional scientific monitoring with transparent evidence states',
          'origin': 'user',
        },
      'platformTargets':
        {
          'value': ['mobile 390x844', 'desktop 1440x1024', 'tablet adaptive rail'],
          'origin': 'user',
        },
      'primary': { 'value': '#0b78a3', 'origin': 'existing-brief' },
      'harmony': { 'value': 'analogous water cyan/navy', 'origin': 'existing-brief' },
      'typography': { 'value': 'Inter, compact operational hierarchy', 'origin': 'project' },
    },
  'derivation':
    {
      'provenance':
        [
          '@ankhorage/zora 36.10.1',
          '@ankhorage/color-theory 0.5.0',
          '@ankhorage/templates 13.49.0',
        ],
      'diagnostics': [],
      'assumptions':
        [
          'The owner-approved Urban Water Monitor Logo Concept.png is the source for the design-reference lockup, mark and app icon.',
        ],
      'unsupported':
        [
          'Live scenario, radar, and trusted-transfer interactions are shown only with explicit pending/restricted states.',
        ],
      'ownerRuntimeDrift': [],
    },
  'documentKind': 'configuration',
  'language': 'en',
  'openDecisions': [],
  'schema': 'zora-designer/v1',
  'screens':
    [
      {
        'id': '01-sign-in',
        'purpose': 'Authentication',
        'mobile': 'uwm-reference-01-sign-in.svg#mobile',
        'desktop': 'uwm-reference-01-sign-in.svg#desktop',
        'evidence': 'uwm-reference-01-sign-in.svg',
      },
      {
        'id': '02-onboarding-context',
        'purpose': 'Onboarding',
        'mobile': 'uwm-reference-02-onboarding-context.svg#mobile',
        'desktop': 'uwm-reference-02-onboarding-context.svg#desktop',
        'evidence': 'uwm-reference-02-onboarding-context.svg',
      },
      {
        'id': '03-dashboard',
        'purpose': 'Dashboard',
        'mobile': 'uwm-reference-03-dashboard.svg#mobile',
        'desktop': 'uwm-reference-03-dashboard.svg#desktop',
        'evidence': 'uwm-reference-03-dashboard.svg',
      },
      {
        'id': '04-more-navigation',
        'purpose': 'Secondary navigation',
        'mobile': 'uwm-reference-04-more-navigation.svg#mobile',
        'desktop': 'uwm-reference-04-more-navigation.svg#desktop',
        'evidence': 'uwm-reference-04-more-navigation.svg',
      },
      {
        'id': '05-map-sites',
        'purpose': 'Map and sites',
        'mobile': 'uwm-reference-05-map-sites.svg#mobile',
        'desktop': 'uwm-reference-05-map-sites.svg#desktop',
        'evidence': 'uwm-reference-05-map-sites.svg',
      },
      {
        'id': '06-site-detail',
        'purpose': 'Site detail',
        'mobile': 'uwm-reference-06-site-detail.svg#mobile',
        'desktop': 'uwm-reference-06-site-detail.svg#desktop',
        'evidence': 'uwm-reference-06-site-detail.svg',
      },
      {
        'id': '07-catchments-infrastructure',
        'purpose': 'Catchments and infrastructure',
        'mobile': 'uwm-reference-07-catchments-infrastructure.svg#mobile',
        'desktop': 'uwm-reference-07-catchments-infrastructure.svg#desktop',
        'evidence': 'uwm-reference-07-catchments-infrastructure.svg',
      },
      {
        'id': '08-bgi-detail',
        'purpose': 'Blue-green infrastructure',
        'mobile': 'uwm-reference-08-bgi-detail.svg#mobile',
        'desktop': 'uwm-reference-08-bgi-detail.svg#desktop',
        'evidence': 'uwm-reference-08-bgi-detail.svg',
      },
      {
        'id': '09-events',
        'purpose': 'Scientific events',
        'mobile': 'uwm-reference-09-events.svg#mobile',
        'desktop': 'uwm-reference-09-events.svg#desktop',
        'evidence': 'uwm-reference-09-events.svg',
      },
      {
        'id': '10-event-detail',
        'purpose': 'Scientific event detail',
        'mobile': 'uwm-reference-10-event-detail.svg#mobile',
        'desktop': 'uwm-reference-10-event-detail.svg#desktop',
        'evidence': 'uwm-reference-10-event-detail.svg',
      },
      {
        'id': '11-campaigns-tasks',
        'purpose': 'Campaigns and tasks',
        'mobile': 'uwm-reference-11-campaigns-tasks.svg#mobile',
        'desktop': 'uwm-reference-11-campaigns-tasks.svg#desktop',
        'evidence': 'uwm-reference-11-campaigns-tasks.svg',
      },
      {
        'id': '12-campaign-detail',
        'purpose': 'Campaign detail',
        'mobile': 'uwm-reference-12-campaign-detail.svg#mobile',
        'desktop': 'uwm-reference-12-campaign-detail.svg#desktop',
        'evidence': 'uwm-reference-12-campaign-detail.svg',
      },
      {
        'id': '13-field-capture',
        'purpose': 'Field capture',
        'mobile': 'uwm-reference-13-field-capture.svg#mobile',
        'desktop': 'uwm-reference-13-field-capture.svg#desktop',
        'evidence': 'uwm-reference-13-field-capture.svg',
      },
      {
        'id': '14-field-observation-form',
        'purpose': 'Observation form',
        'mobile': 'uwm-reference-14-field-observation-form.svg#mobile',
        'desktop': 'uwm-reference-14-field-observation-form.svg#desktop',
        'evidence': 'uwm-reference-14-field-observation-form.svg',
      },
      {
        'id': '15-sample-custody',
        'purpose': 'Sample chain of custody',
        'mobile': 'uwm-reference-15-sample-custody.svg#mobile',
        'desktop': 'uwm-reference-15-sample-custody.svg#desktop',
        'evidence': 'uwm-reference-15-sample-custody.svg',
      },
      {
        'id': '16-sensors-maintenance',
        'purpose': 'Sensors and calibration',
        'mobile': 'uwm-reference-16-sensors-maintenance.svg#mobile',
        'desktop': 'uwm-reference-16-sensors-maintenance.svg#desktop',
        'evidence': 'uwm-reference-16-sensors-maintenance.svg',
      },
      {
        'id': '17-laboratory-results',
        'purpose': 'Laboratory results',
        'mobile': 'uwm-reference-17-laboratory-results.svg#mobile',
        'desktop': 'uwm-reference-17-laboratory-results.svg#desktop',
        'evidence': 'uwm-reference-17-laboratory-results.svg',
      },
      {
        'id': '18-pollutant-catalogue',
        'purpose': 'Pollutant catalogue',
        'mobile': 'uwm-reference-18-pollutant-catalogue.svg#mobile',
        'desktop': 'uwm-reference-18-pollutant-catalogue.svg#desktop',
        'evidence': 'uwm-reference-18-pollutant-catalogue.svg',
      },
      {
        'id': '19-results-analysis',
        'purpose': 'Results and analysis',
        'mobile': 'uwm-reference-19-results-analysis.svg#mobile',
        'desktop': 'uwm-reference-19-results-analysis.svg#desktop',
        'evidence': 'uwm-reference-19-results-analysis.svg',
      },
      {
        'id': '20-model-comparison',
        'purpose': 'Model and effect comparison',
        'mobile': 'uwm-reference-20-model-comparison.svg#mobile',
        'desktop': 'uwm-reference-20-model-comparison.svg#desktop',
        'evidence': 'uwm-reference-20-model-comparison.svg',
      },
      {
        'id': '21-scientific-metadata',
        'purpose': 'Scientific metadata',
        'mobile': 'uwm-reference-21-scientific-metadata.svg#mobile',
        'desktop': 'uwm-reference-21-scientific-metadata.svg#desktop',
        'evidence': 'uwm-reference-21-scientific-metadata.svg',
      },
      {
        'id': '22-quality-assurance',
        'purpose': 'Quality assurance',
        'mobile': 'uwm-reference-22-quality-assurance.svg#mobile',
        'desktop': 'uwm-reference-22-quality-assurance.svg#desktop',
        'evidence': 'uwm-reference-22-quality-assurance.svg',
      },
      {
        'id': '23-official-sources',
        'purpose': 'Official data sources',
        'mobile': 'uwm-reference-23-official-sources.svg#mobile',
        'desktop': 'uwm-reference-23-official-sources.svg#desktop',
        'evidence': 'uwm-reference-23-official-sources.svg',
      },
      {
        'id': '24-import-export-sharing',
        'purpose': 'Import export sharing',
        'mobile': 'uwm-reference-24-import-export-sharing.svg#mobile',
        'desktop': 'uwm-reference-24-import-export-sharing.svg#desktop',
        'evidence': 'uwm-reference-24-import-export-sharing.svg',
      },
      {
        'id': '25-reports-publications',
        'purpose': 'Reports and publications',
        'mobile': 'uwm-reference-25-reports-publications.svg#mobile',
        'desktop': 'uwm-reference-25-reports-publications.svg#desktop',
        'evidence': 'uwm-reference-25-reports-publications.svg',
      },
      {
        'id': '26-project-team-permissions',
        'purpose': 'Projects teams permissions',
        'mobile': 'uwm-reference-26-project-team-permissions.svg#mobile',
        'desktop': 'uwm-reference-26-project-team-permissions.svg#desktop',
        'evidence': 'uwm-reference-26-project-team-permissions.svg',
      },
      {
        'id': '27-profile-settings-help',
        'purpose': 'Profile settings help',
        'mobile': 'uwm-reference-27-profile-settings-help.svg#mobile',
        'desktop': 'uwm-reference-27-profile-settings-help.svg#desktop',
        'evidence': 'uwm-reference-27-profile-settings-help.svg',
      },
      {
        'id': '28-loading',
        'purpose': 'Loading state',
        'mobile': 'uwm-reference-28-loading.svg#mobile',
        'desktop': 'uwm-reference-28-loading.svg#desktop',
        'evidence': 'uwm-reference-28-loading.svg',
      },
      {
        'id': '29-empty',
        'purpose': 'Empty state',
        'mobile': 'uwm-reference-29-empty.svg#mobile',
        'desktop': 'uwm-reference-29-empty.svg#desktop',
        'evidence': 'uwm-reference-29-empty.svg',
      },
      {
        'id': '30-error',
        'purpose': 'Error state',
        'mobile': 'uwm-reference-30-error.svg#mobile',
        'desktop': 'uwm-reference-30-error.svg#desktop',
        'evidence': 'uwm-reference-30-error.svg',
      },
      {
        'id': '31-permission',
        'purpose': 'Permission state',
        'mobile': 'uwm-reference-31-permission.svg#mobile',
        'desktop': 'uwm-reference-31-permission.svg#desktop',
        'evidence': 'uwm-reference-31-permission.svg',
      },
    ],
  'source':
    {
      'mode': 'screens',
      'inputs':
        [
          'templates issue #1717',
          'existing UWM design.png',
          'owner-approved Urban Water Monitor Logo Concept.png',
          'current UWM routes and features',
          'merged and open linked UWM pull requests',
        ],
      'evidence':
        [
          {
            'id': 'existing-board',
            'location': 'assets/screens/design.png',
            'observation': 'Existing approved seven-screen design evidence.',
          },
          {
            'id': 'owner-approved-logo-concept',
            'location': 'assets/screens/Urban-Water-Monitor-Logo-Concept.png',
            'observation': 'Owner-approved source for the cyan/navy monitoring-node droplet, UWM wordmark and Urban Water Monitor name.',
          },
          {
            'id': 'manifest',
            'location': 'createAppManifest.ts',
            'observation': 'Current merged route inventory and evidence semantics.',
          },
          {
            'id': 'owner',
            'location': '@ankhorage/zora 36.10.1',
            'observation': 'Installed owner metadata inspected with zora-designer owner-api.',
          },
        ],
      'capabilityLimitations':
        [
          'Scenario UI awaits the prerequisites in #1707.',
          'Radar reading UI awaits the prerequisites in #1708.',
          'Trusted-host materialization blocks live transfer work in draft PR #1703.',
        ],
    },
  'status': 'resolved-with-gaps',
  'tokens':
    {
      'source': 'installed owner metadata',
      'palette': { 'navy': '#103d59', 'water': '#0b78a3', 'cyan': '#13a8b7', 'surface': '#f7fbfc' },
    },
  'validation':
    {
      'scope': 'composition',
      'status': 'pass-with-gaps',
      'applicationGate': 'not-applicable',
      'gates':
        [
          {
            'id': 'paired-references',
            'status': 'pass',
            'evidence': '31 individually rendered paired SVG references',
          },
        ],
      'blockers': [],
      'ownerRuntimeDrift':
        [
          'Pending owner integrations are labelled rather than represented as completed runtime flows.',
        ],
    },
}
---

# ZORA Designer

## Design direction

Water-oriented cyan and deep-navy operational design. Measured, modelled, missing and unverified evidence always use an explicit label and supporting text.

## Resolved decisions and origins

The user supplied the required adaptive navigation and areas. Existing UWM evidence supplied the visual identity, and the owner-approved Urban Water Monitor Logo Concept supplied the logo source. Installed owner metadata supplied the current ZORA provenance.

## Color system

Water cyan communicates the primary task; green, amber and red are reserved for named status states and are never the sole evidence cue.

## Typography

Compact operational hierarchy with readable labels, tabular-style facts, and explicit unit/provenance text.

## Layout, shape, elevation, and motion

390x844 mobile has a fixed five-item bottom navigation. Desktop has one grouped sidebar. Tablet resolves to an adaptive rail. No duplicate navigation is introduced.

## Component and interaction states

The four system-state references show loading, empty, error and permission-restricted states; visual evidence does not assert implementation behaviour.

## Screen specifications

Each screen record names one individual paired mobile and desktop SVG. The companion inventory maps route families and pending workflow scope.

## Accessibility and validation

Composition was checked by rendering each SVG. Runtime semantics, focus, contrast measurement, reflow and interactions are not assessable from design references.

## Audit summary

This is a configuration/composition record, not a runtime accessibility or product-acceptance audit.

## Findings and remediation

No fabricated scientific result or completed integration appears in the references.

## Risks needing verification

The logo assets remain design evidence and are not runtime media.

## Not assessable

Runtime navigation, authorization, persistence, screen-reader semantics, keyboard behavior, responsive reflow and data-source connectivity.

## Open decisions

No design decision is open; integration availability remains outside this design task.

## User notes

Design-reference task only. No manifest, bindings, catalog, host, or PR #1703 changes were made.

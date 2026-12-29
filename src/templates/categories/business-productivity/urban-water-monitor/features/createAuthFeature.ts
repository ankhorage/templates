import type { ComponentDataBindingRegistry, ScreenRegistry } from '@ankhorage/contracts';
import type { AuthFlowConfig } from '@ankhorage/contracts/auth';

import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { literal } from '../utils/literal.js';

const SIGN_IN_RESULT = 'uwm.auth.signIn';

/*** Build the UWM sign-in screen and bind navigation to the confirmed Auth result. */
export function createAuthFeature(flow: AuthFlowConfig): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly { name: string; path: string; screenId: string }[];
} {
  return {
    screens: {
      'sign-in': createPage(
        {
          id: 'sign-in',
          title: 'Sign in',
          description: 'Secure access with an approved organisation account.',
        },
        [
          createNode('Heading', 'sign-in-title', { text: 'Sign in', level: 1, size: 'h3' }),
          createNode('Text', 'sign-in-intro', {
            text: 'Use your approved organisation account.',
          }),
          createNode('SignInForm', 'uwm-sign-in-form', {
            identifiers: ['email'],
            identifierLabel: 'Email',
            secretLabel: 'Password',
            submitLabel: 'Continue securely',
          }),
          createNode('Text', 'sign-in-status', {
            text: 'Enter your email and password to continue.',
            variant: 'bodySmall',
          }),
          createNode('Text', 'sign-in-help', {
            text: 'For access help, contact your organisation administrator.',
            variant: 'caption',
            emphasis: 'muted',
          }),
        ],
      ),
    },
    bindings: {
      'uwm-sign-in-form': {
        componentId: 'uwm-sign-in-form',
        componentType: 'SignInForm',
        events: {
          submit: [
            {
              target: {
                capability: 'auth.signIn',
                input: {
                  identifier: {
                    kind: 'object',
                    fields: {
                      kind: { capability: 'signInForm.submit', path: 'payload.identifierKind' },
                      value: { capability: 'signInForm.submit', path: 'payload.identifier' },
                    },
                  },
                  password: { capability: 'signInForm.submit', path: 'payload.secret' },
                },
                result: SIGN_IN_RESULT,
              },
            },
            {
              target: {
                capability: 'navigator.navigate',
                input: { route: literal(flow.postSignInRoute) },
              },
              when: {
                source: { capability: 'auth.signIn', result: SIGN_IN_RESULT },
                operator: 'exists',
              },
            },
          ],
        },
      },
      'sign-in-status': {
        componentId: 'sign-in-status',
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'lookup',
              source: { capability: 'auth.signIn', result: SIGN_IN_RESULT, path: 'authenticated' },
              cases: [{ key: true, value: literal('Signed in.') }],
              fallback: literal('Enter your email and password to continue.'),
            },
            loading: { state: 'loading', value: literal('Signing in…') },
            error: {
              state: 'error',
              value: literal('Sign-in failed. Check your credentials and try again.'),
            },
          },
        },
      },
    },
    routes: [{ name: flow.signInRoute, path: `/${flow.signInRoute}`, screenId: 'sign-in' }],
  };
}

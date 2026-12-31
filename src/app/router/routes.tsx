import { Navigate, type RouteObject } from 'react-router';
import { ApplicationLoadingScreen } from '@/components/feedback/BlockingActivity';
import { routes } from '@/constants/routes';
import { NotFoundPage } from './NotFoundPage';
import { RootLayout } from './RootLayout';
import { RouteErrorPage } from './RouteErrorPage';
import { ProtectedWorkspace } from './ProtectedWorkspace';
const authPage =
  (
    key:
      | 'AdminSetupPage'
      | 'AuthShell'
      | 'LoginPage'
      | 'ForgotPasswordPage'
      | 'ResetPasswordPage'
      | 'VerificationMethodPage'
      | 'SmsVerificationPage'
      | 'AuthenticatorVerificationPage'
      | 'AuthenticatorSetupPage'
      | 'CheckEmailPage'
      | 'RegistrationEmailPage'
      | 'VerifyEmailPage'
      | 'RecoveryVerificationPage'
      | 'RecoveryCodesPage'
      | 'AuthCompletionPage'
      | 'AccessDeniedPage',
  ) =>
  async () => ({ Component: (await import('@/features/auth'))[key] });
export const routeConfig: RouteObject[] = [
  {
    Component: RootLayout,
    ErrorBoundary: RouteErrorPage,
    hydrateFallbackElement: <ApplicationLoadingScreen />,
    children: [
      { index: true, element: <Navigate to={routes.login} replace /> },
      {
        lazy: authPage('AuthShell'),
        children: [
          { path: routes.login, lazy: authPage('LoginPage') },
          { path: routes.adminSetup, lazy: authPage('AdminSetupPage') },
          {
            path: routes.register,
            lazy: async () => ({
              Component: (await import('@/features/auth/signup')).RegisterPage,
            }),
          },
          {
            path: routes.registrationEmail,
            lazy: authPage('RegistrationEmailPage'),
          },
          { path: routes.verifyEmail, lazy: authPage('VerifyEmailPage') },
          {
            path: routes.verification,
            lazy: authPage('VerificationMethodPage'),
          },
          {
            path: routes.signupVerification,
            lazy: authPage('VerificationMethodPage'),
          },
          {
            path: routes.signupPhone,
            lazy: async () => ({
              Component: (await import('@/features/auth/signup'))
                .PhoneEnrollmentPage,
            }),
          },
          {
            path: routes.smsVerification,
            lazy: authPage('SmsVerificationPage'),
          },
          { path: routes.signupSms, lazy: authPage('SmsVerificationPage') },
          {
            path: routes.signupAuthenticator,
            lazy: authPage('AuthenticatorSetupPage'),
          },
          {
            path: routes.authenticatorVerification,
            lazy: authPage('AuthenticatorVerificationPage'),
          },
          {
            path: routes.signupAuthenticatorCode,
            lazy: authPage('AuthenticatorVerificationPage'),
          },
          {
            path: routes.recoveryVerification,
            lazy: authPage('RecoveryVerificationPage'),
          },
          { path: routes.recoveryCodes, lazy: authPage('RecoveryCodesPage') },
          { path: routes.authComplete, lazy: authPage('AuthCompletionPage') },
          { path: routes.authAccessDenied, lazy: authPage('AccessDeniedPage') },
          { path: routes.forgotPassword, lazy: authPage('ForgotPasswordPage') },
          { path: routes.checkEmail, lazy: authPage('CheckEmailPage') },
          { path: routes.resetPassword, lazy: authPage('ResetPasswordPage') },
        ],
      },
      {
        element: <ProtectedWorkspace area="admin" />,
        children: [
          ...['notifications', 'admin-management', 'alerts', 'support'].map(
            (section) => ({
              path: '/admin/' + section,
              lazy: async () => ({
                Component: (await import('@/features/admin/workspace'))
                  .WorkspacePage,
              }),
            }),
          ),
          {
            path: routes.admin,
            lazy: async () => ({
              Component: (await import('@/features/admin')).AdminPage,
            }),
          },
          {
            path: '/admin/master-dashboard',
            element: <Navigate to={routes.admin} replace />,
          },
          {
            path: routes.adminMerchants,
            lazy: async () => ({
              Component: (await import('@/features/admin')).MerchantListPage,
            }),
          },
          {
            path: routes.adminProductsStore,
            lazy: async () => ({
              Component: (await import('@/features/admin/products-store'))
                .ProductsStoreLayout,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/admin/products-store'))
                    .ProductsStorePage,
                }),
              },
              ...[
                'products/:productId',
                'inventory/:inventoryId',
                'orders/:orderId',
                'returns/:returnId',
                'customers/:storeCustomerId',
              ].map((path) => ({
                path,
                lazy: async () => ({
                  Component: (await import('@/features/admin/products-store'))
                    .ProductsStorePage,
                }),
              })),
            ],
          },
          {
            path: routes.adminSubscriptions,
            lazy: async () => ({
              Component: (await import('@/features/admin/subscriptions'))
                .SubscriptionsPage,
            }),
          },
          {
            path: routes.adminMerchantProfile,
            lazy: async () => ({
              Component: (await import('@/features/admin/merchant-profile'))
                .MerchantProfilePage,
            }),
          },
          ...[
            routes.adminPayments,
            routes.adminTransaction,
            routes.adminSettlement,
          ].map((path) => ({
            path,
            lazy: async () => ({
              Component: (await import('@/features/admin/payments'))
                .PaymentsPage,
            }),
          })),
          {
            path: '/admin/merchant-dashboard',
            lazy: async () => ({
              Component: (await import('@/features/merchant'))
                .MerchantOperatorPage,
            }),
          },
          {
            path: '/admin/merchant-dashboard/customers',
            lazy: async () => ({
              Component: (await import('@/features/customers'))
                .OperatorCustomersLayout,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/customers'))
                    .CustomerListPage,
                }),
              },
              {
                path: ':customerId',
                lazy: async () => ({
                  Component: (await import('@/features/customers'))
                    .CustomerProfilePage,
                }),
              },
            ],
          },
        ],
      },
      {
        element: <ProtectedWorkspace area="merchant" />,
        children: [
          {
            path: routes.merchant,
            lazy: async () => ({
              Component: (await import('@/features/merchant')).MerchantPage,
            }),
          },
          {
            path: '/merchant/account',
            lazy: async () => ({
              Component: (await import('@/features/merchant'))
                .MerchantAccountPage,
            }),
          },
          {
            path: routes.customers,
            lazy: async () => ({
              Component: (await import('@/features/customers')).CustomersLayout,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/customers'))
                    .CustomerListPage,
                }),
              },
              {
                path: ':customerId',
                lazy: async () => ({
                  Component: (await import('@/features/customers'))
                    .CustomerProfilePage,
                }),
              },
            ],
          },
        ],
      },
      ...(import.meta.env.DEV
        ? [
            {
              path: '/__preview/auth',
              lazy: authPage('AuthShell'),
              children: [
                {
                  lazy: async () => ({
                    Component: (await import('@/features/auth/preview'))
                      .SignupLayout,
                  }),
                  children: [
                    {
                      path: routes.signupBusiness,
                      lazy: async () => ({
                        Component: (await import('@/features/auth/preview'))
                          .SignupBusinessPage,
                      }),
                    },
                    {
                      path: routes.signupIndustry,
                      lazy: async () => ({
                        Component: (await import('@/features/auth/preview'))
                          .SignupIndustryPage,
                      }),
                    },
                    {
                      path: routes.signupDocuments,
                      lazy: async () => ({
                        Component: (await import('@/features/auth/preview'))
                          .SignupDocumentsPage,
                      }),
                    },
                    {
                      path: routes.signupSubmitted,
                      lazy: async () => ({
                        Component: (await import('@/features/auth/preview'))
                          .SignupSubmittedPage,
                      }),
                    },
                  ],
                },
              ],
            },
          ]
        : []),
      { path: '*', Component: NotFoundPage },
    ],
  },
];

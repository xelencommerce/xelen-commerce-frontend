import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ProfileSkeleton } from './ProfileSkeleton';
it('announces loading once and exposes no unfinished actions or merchant values', () => {
  const { container } = render(<ProfileSkeleton />);
  expect(
    screen.getByRole('status', { name: 'Loading merchant profile' }),
  ).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.queryByText('Apex Retail Solutions')).not.toBeInTheDocument();
  expect(container.querySelectorAll('.amp-summary-row')).toHaveLength(1);
  expect(container.querySelectorAll('.amp-finance-row .amp-card')).toHaveLength(
    3,
  );
});

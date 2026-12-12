import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatusAlert } from '@/components/StatusAlert';

describe('StatusAlert', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders fixed at the top and auto-dismisses after 4 seconds', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();

    render(
      <StatusAlert
        variant="success"
        message="Booking confirmed!"
        onDismiss={onDismiss}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('fixed', 'top-4');
    expect(screen.getByText('Booking confirmed!')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

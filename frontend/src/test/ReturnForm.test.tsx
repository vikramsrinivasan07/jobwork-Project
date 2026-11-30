import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReturnForm } from '../components/ReturnForm';

describe('ReturnForm', () => {
  it('shows live pending, blocks over-return, then confirms before submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReturnForm pending={50} onSubmit={onSubmit} onCancel={() => {}} />);

    const review = screen.getByRole('button', { name: /review return/i });
    expect(review).toBeDisabled();
    expect(screen.getByText(/pending after this return/i)).toHaveTextContent('50');

    await user.type(screen.getByLabelText('Accepted'), '40');
    expect(screen.getByText(/pending after this return/i)).toHaveTextContent('10');

    // 40 + 20 = 60 > 50 -> blocked with message
    await user.type(screen.getByLabelText('Rejected'), '20');
    expect(screen.getByText(/pending after this return/i)).toHaveTextContent('-10');
    expect(screen.getByRole('alert')).toHaveTextContent(/10 more than the 50 pieces pending/);
    expect(review).toBeDisabled();

    // fix it: 40 + 5 + 3 + 2 = 50
    await user.clear(screen.getByLabelText('Rejected'));
    await user.type(screen.getByLabelText('Rejected'), '5');
    await user.type(screen.getByLabelText('Rework'), '3');
    await user.type(screen.getByLabelText('Scrap'), '2');
    expect(review).toBeEnabled();

    await user.click(review);
    // confirmation summary appears and nothing has been sent yet
    expect(screen.getByRole('heading', { name: /confirm return/i })).toBeInTheDocument();
    expect(screen.getByText(/total returned/i)).toHaveTextContent('50');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirm and save return/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ accepted: 40, rejected: 5, rework: 3, scrap: 2 }));
  });

  it('shows the server error and lets the user retry', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('Returned quantity (5) exceeds pending quantity (0).'))
      .mockResolvedValueOnce(undefined);
    render(<ReturnForm pending={5} onSubmit={onSubmit} onCancel={() => {}} />);
    await user.type(screen.getByLabelText('Accepted'), '5');
    await user.click(screen.getByRole('button', { name: /review return/i }));
    await user.click(screen.getByRole('button', { name: /confirm and save return/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/exceeds pending/);
    await user.click(screen.getByRole('button', { name: /confirm and save return/i }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });
});

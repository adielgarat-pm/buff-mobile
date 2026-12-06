/**
 * BirthMonthField (native) — the two-select month+year control used in
 * onboarding. Key contract: it emits a { year, month } pair only once BOTH
 * have been chosen, so a half-filled picker never satisfies UStep1's required
 * check.
 */
import { render, fireEvent } from '@testing-library/react-native';
import BirthMonthField from '../BirthMonthField';

describe('BirthMonthField (native)', () => {
  it('does not emit until both month and year are chosen', () => {
    const onChange = jest.fn();
    const api = render(
      <BirthMonthField
        value={null}
        onChange={onChange}
        monthLabel="Month"
        yearLabel="Year"
        placeholder="Birth month and year"
        locale="en"
      />,
    );

    // Open the month list and pick June (month 6) — not enough on its own.
    fireEvent.press(api.getByTestId('birth-month-select'));
    fireEvent.press(api.getByTestId('birth-month-opt-6'));
    expect(onChange).not.toHaveBeenCalled();

    // Open the year list and pick a year → now it emits the full pair.
    fireEvent.press(api.getByTestId('birth-year-select'));
    const year = new Date().getFullYear() - 10;
    fireEvent.press(api.getByTestId(`birth-year-opt-${year}`));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ year, month: 6 });
  });
});

/**
 * FirstContactMoment — the first-contact co-design overlay (C1d).
 * Anchored default, highlight-moves-on-tap (visible consequence), commit on the
 * second tap of the highlighted card, one-tap skip, dismissible coaching line,
 * band-specific header, and the 0/1/many degrade behaviour.
 */
import { render, fireEvent, within } from '@testing-library/react-native';
import FirstContactMoment, {
  type FirstContactMission,
  type FirstContactPalette,
} from '../FirstContactMoment';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}));

const palette: FirstContactPalette = {
  backdrop: '#000a',
  sheetBg: '#fff',
  headerText: '#111',
  coachingText: '#555',
  cardBg: '#eee',
  cardSelectedBg: '#def',
  cardSelectedBorder: '#09f',
  cardText: '#111',
  optionText: '#789',
  startGlyph: '#09f',
  skipText: '#999',
};

const M = (id: string, title: string): FirstContactMission => ({ id, title });
const three = [M('m0', 'Brush teeth'), M('m1', 'Pack bag'), M('m2', 'Read')];

function setup(props: Partial<React.ComponentProps<typeof FirstContactMoment>> = {}) {
  const onPick = jest.fn();
  const onSkip = jest.fn();
  const utils = render(
    <FirstContactMoment
      childName="Dana"
      band="junior"
      missions={three}
      palette={palette}
      onPick={onPick}
      onSkip={onSkip}
      {...props}
    />,
  );
  return { ...utils, onPick, onSkip };
}

describe('FirstContactMoment', () => {
  it('renders the moment and the junior header', () => {
    const { getByTestId } = setup({ band: 'junior' });
    expect(getByTestId('first-contact-moment')).toBeTruthy();
    expect(getByTestId('first-contact-header').props.children).toBe('firstContact.choiceHeader.junior');
  });

  it('uses the teen header for the teen band', () => {
    const { getByTestId } = setup({ band: 'teen' });
    expect(getByTestId('first-contact-header').props.children).toBe('firstContact.choiceHeader.teen');
  });

  it('pre-highlights the first mission (the anchored default)', () => {
    const { getByTestId } = setup();
    expect(within(getByTestId('first-contact-mission-m0')).queryByText('→')).not.toBeNull();
    expect(within(getByTestId('first-contact-mission-m1')).queryByText('→')).toBeNull();
    expect(within(getByTestId('first-contact-mission-m2')).queryByText('→')).toBeNull();
  });

  it('labels only the non-default missions with the swap affordance', () => {
    const { getByTestId } = setup();
    expect(within(getByTestId('first-contact-mission-m0')).queryByText('firstContact.swap')).toBeNull();
    expect(within(getByTestId('first-contact-mission-m1')).queryByText('firstContact.swap')).not.toBeNull();
    expect(within(getByTestId('first-contact-mission-m2')).queryByText('firstContact.swap')).not.toBeNull();
  });

  it('first tap on another mission MOVES the highlight (visible consequence), no commit', () => {
    const { getByTestId, onPick } = setup();
    fireEvent.press(getByTestId('first-contact-mission-m2'));
    expect(within(getByTestId('first-contact-mission-m2')).queryByText('→')).not.toBeNull();
    expect(within(getByTestId('first-contact-mission-m0')).queryByText('→')).toBeNull();
    expect(onPick).not.toHaveBeenCalled();
  });

  it('second tap on the highlighted card COMMITS via onPick', () => {
    const { getByTestId, onPick } = setup();
    // m0 is selected by default → one tap commits it.
    fireEvent.press(getByTestId('first-contact-mission-m0'));
    expect(onPick).toHaveBeenCalledWith('m0');
  });

  it('select-then-commit a non-default mission', () => {
    const { getByTestId, onPick } = setup();
    fireEvent.press(getByTestId('first-contact-mission-m1')); // select
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.press(getByTestId('first-contact-mission-m1')); // commit
    expect(onPick).toHaveBeenCalledWith('m1');
  });

  it('skip calls onSkip', () => {
    const { getByTestId, onSkip } = setup();
    fireEvent.press(getByTestId('first-contact-skip'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('shows the coaching line with a child name and dismisses it without closing the moment', () => {
    const { getByTestId, queryByTestId } = setup();
    expect(getByTestId('first-contact-coaching')).toBeTruthy();
    fireEvent.press(getByTestId('first-contact-coaching-dismiss'));
    expect(queryByTestId('first-contact-coaching')).toBeNull();
    expect(getByTestId('first-contact-moment')).toBeTruthy(); // moment stays
  });

  it('hides the coaching line when there is no child name', () => {
    const { queryByTestId } = setup({ childName: null });
    expect(queryByTestId('first-contact-coaching')).toBeNull();
  });

  describe('degrade matrix', () => {
    it('0 missions → no header, no cards, skip still works', () => {
      const { queryByTestId, getByTestId, onSkip } = setup({ missions: [] });
      expect(queryByTestId('first-contact-header')).toBeNull();
      expect(queryByTestId('first-contact-mission-m0')).toBeNull();
      fireEvent.press(getByTestId('first-contact-skip'));
      expect(onSkip).toHaveBeenCalledTimes(1);
    });

    it('1 mission → selected by default, no swap label, one tap commits', () => {
      const { getByTestId, queryByTestId, onPick } = setup({ missions: [M('solo', 'Snack')] });
      expect(within(getByTestId('first-contact-mission-solo')).queryByText('→')).not.toBeNull();
      expect(queryByTestId('first-contact-mission-m1')).toBeNull();
      expect(within(getByTestId('first-contact-mission-solo')).queryByText('firstContact.swap')).toBeNull();
      fireEvent.press(getByTestId('first-contact-mission-solo'));
      expect(onPick).toHaveBeenCalledWith('solo');
    });
  });
});

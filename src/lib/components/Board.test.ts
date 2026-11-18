import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import Board from './Board.svelte';
import { buildAxis } from '$lib/time/axis';
import { createDefaultSettings } from '$lib/settings/defaults';
import { normalizeRange } from '$lib/time/range';

const at = (iso: string) => Date.parse(iso);

it('renders a ruler, one row per zone, and focused local times', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: true,
      range: null,
      settings,
    },
  });
  expect(screen.getByRole('grid', { name: /world clock/i })).toBeInTheDocument();
  expect(screen.getAllByRole('row')).toHaveLength(settings.zones.length + 1);
  expect(within(screen.getByTestId('row-Europe/Madrid')).getByText('13:00')).toBeInTheDocument();
  expect(within(screen.getByTestId('row-America/New_York')).getByText('07:00')).toBeInTheDocument();
  expect(screen.getAllByTestId('hour-label').length).toBeGreaterThanOrEqual(24);
});

it('shows precise day periods and omits the home date', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: true,
      range: null,
      settings,
    },
  });

  const madrid = within(screen.getByTestId('row-Europe/Madrid'));
  const newYork = within(screen.getByTestId('row-America/New_York'));
  expect(madrid.getByText('Afternoon')).toBeInTheDocument();
  expect(madrid.getByText('Working')).toBeInTheDocument();
  expect(newYork.getByText('Early morning')).toBeInTheDocument();
  expect(newYork.queryByText('Working')).toBeNull();
  for (const status of screen.getAllByTestId('row-status')) {
    expect(within(status).queryByText('Thu 5')).toBeNull();
  }
});

it('shows a zone date only when it differs from the home date', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-06', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T23:30:00Z'),
      nowMs: at('2026-11-05T23:30:00Z'),
      followNow: true,
      range: null,
      settings,
    },
  });

  const newYork = within(screen.getByTestId('row-America/New_York'));
  const madrid = within(screen.getByTestId('row-Europe/Madrid'));
  expect(within(newYork.getByTestId('row-status')).getByText('Thu 5')).toBeInTheDocument();
  expect(newYork.getByText('Evening')).toBeInTheDocument();
  expect(within(madrid.getByTestId('row-status')).queryByText('Fri 6')).toBeNull();
  expect(madrid.getByText('Night')).toBeInTheDocument();
});

it('draws the focus line and only draws now when it is in view', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const axis = buildAxis('Europe/Madrid', '2026-11-05', '24h');
  const { container } = render(Board, {
    props: {
      axis,
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T18:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });
  expect(container.querySelector('[data-testid="focus-line"]')).toHaveStyle('--position: 79.1667%');
  expect(container.querySelector('[data-testid="now-line"]')).not.toBeNull();
});

it('hides focus and now markers when another day is in view', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-06', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-06T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });
  expect(container.querySelector('[data-testid="focus-line"]')).toBeNull();
  expect(container.querySelector('[data-testid="focus-handle"]')).toBeNull();
  expect(container.querySelector('[data-testid="now-line"]')).toBeNull();
  expect(container.querySelectorAll('[data-testid="row-focus-line"]')).toHaveLength(0);
});

it('hides markers when the window shifts past the focus and now', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h', 18),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: true,
      range: null,
      settings,
    },
  });
  expect(container.querySelector('[data-testid="focus-line"]')).toBeNull();
  expect(container.querySelector('[data-testid="focus-handle"]')).toBeNull();
  expect(container.querySelector('[data-testid="now-line"]')).toBeNull();
  expect(container.querySelector('[data-testid="hover-slot"]')).toBeNull();
});

it('hides range visuals when the range is outside the shifted window', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h', 18),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: normalizeRange(at('2026-11-05T04:00:00Z'), at('2026-11-05T06:00:00Z')),
      settings,
    },
  });
  expect(container.querySelector('[data-testid="range-fill"]')).toBeNull();
  expect(container.querySelector('[data-testid="range-outline"]')).toBeNull();
  expect(container.querySelectorAll('[data-testid="row-range-fill"]')).toHaveLength(0);
});

it('highlights the selected range across every row', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: normalizeRange(at('2026-11-05T06:00:00Z'), at('2026-11-05T12:00:00Z')),
      settings,
    },
  });
  expect(container.querySelectorAll('[data-testid="row-range-fill"]')).toHaveLength(
    settings.zones.length,
  );
  expect(container.querySelector('[data-testid="range-fill"]')).not.toBeNull();
  expect(container.querySelector('[data-testid="range-outline"]')).not.toBeNull();
});

it('hides display fields when their settings are off', () => {
  const settings = {
    ...createDefaultSettings('Europe/Madrid'),
    showAbbreviation: false,
    showIana: true,
    showUtcOffset: false,
    showDst: false,
  };
  render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-07-01', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-07-01T12:00:00Z'),
      nowMs: at('2026-07-01T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });
  expect(screen.queryByText('EDT')).not.toBeInTheDocument();
  expect(screen.getByText('America/New_York')).toBeInTheDocument();
  expect(screen.queryByText('UTC−4')).not.toBeInTheDocument();
  expect(screen.queryByText('DST')).not.toBeInTheDocument();
});

it('shows abbreviation, exact offset, and DST when enabled', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-07-01', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-07-01T12:00:00Z'),
      nowMs: at('2026-07-01T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });
  expect(screen.getByText('EDT')).toBeInTheDocument();
  expect(screen.getByText('UTC−4')).toBeInTheDocument();
  expect(screen.getAllByText('DST').length).toBeGreaterThan(0);
  expect(within(screen.getByTestId('row-Asia/Kolkata')).queryByText('DST')).toBeNull();
});

it('preselects the focus hour and follows hover', async () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });
  const timeline = container.querySelector<HTMLElement>(
    '[data-testid="row-Europe/Madrid"] [data-timeline]',
  );
  const grid = container.querySelector<HTMLElement>('[role="grid"]');
  if (!timeline || !grid) throw new Error('board markup missing');

  timeline.getBoundingClientRect = () => ({
    left: 0,
    width: 240,
    top: 0,
    height: 56,
    right: 240,
    bottom: 56,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  expect(screen.getByTestId('hover-slot')).toHaveStyle('left: 54.1667%');

  await fireEvent.pointerMove(timeline, { clientX: 110, pointerType: 'mouse' });
  expect(screen.getByTestId('hover-slot')).toHaveStyle('left: 45.8333%');
  expect(screen.getByTestId('hover-slot')).toHaveStyle('width: 4.1667%');
  expect(
    within(screen.getByTestId('row-America/New_York')).getByTestId('crosshair-dim-left'),
  ).toHaveClass('opacity-100');
  expect(
    within(screen.getByTestId('row-Europe/Madrid')).getByTestId('crosshair-dim-left'),
  ).toHaveClass('opacity-0');
  expect(
    within(screen.getByTestId('row-America/New_York')).getByTestId('row-crosshair-dim'),
  ).toHaveClass('opacity-100');
  expect(screen.getByTestId('ruler-crosshair-dim-left')).toHaveClass('opacity-100');
  expect(
    within(screen.getByTestId('row-Europe/Madrid')).getByTestId('hover-row-border'),
  ).toHaveClass('opacity-100');
  expect(
    within(screen.getByTestId('row-America/New_York')).getByTestId('hover-row-border'),
  ).toHaveClass('opacity-0');

  await fireEvent.pointerLeave(grid);
  expect(screen.getByTestId('hover-slot')).toHaveStyle('left: 54.1667%');
  expect(screen.getByTestId('ruler-crosshair-dim-left')).toHaveClass('opacity-0');
  expect(
    within(screen.getByTestId('row-America/New_York')).getByTestId('crosshair-dim-left'),
  ).toHaveClass('opacity-0');
  expect(
    within(screen.getByTestId('row-Europe/Madrid')).getByTestId('hover-row-border'),
  ).toHaveClass('opacity-0');
});

it('recovers hover when a drag ends without a pointerup', async () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
      onSetFocus: vi.fn(),
      onSetRange: vi.fn(),
      onRangeChange: vi.fn(),
    },
  });
  const timeline = container.querySelector<HTMLElement>(
    '[data-testid="row-Europe/Madrid"] [data-row-timeline]',
  );
  if (!timeline) throw new Error('timeline missing');
  timeline.getBoundingClientRect = () => ({
    left: 0,
    width: 240,
    top: 0,
    height: 56,
    right: 240,
    bottom: 56,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  await fireEvent.pointerDown(timeline, {
    clientX: 60,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    buttons: 1,
  });
  await fireEvent.pointerMove(timeline, {
    clientX: 180,
    pointerId: 1,
    pointerType: 'mouse',
    buttons: 0,
  });
  expect(screen.getByTestId('hover-slot')).toHaveStyle('left: 75%');

  await fireEvent.pointerDown(timeline, {
    clientX: 60,
    pointerId: 2,
    pointerType: 'mouse',
    button: 0,
    buttons: 1,
  });
  await fireEvent.keyDown(window, { key: 'Escape' });
  await fireEvent.pointerMove(timeline, {
    clientX: 120,
    pointerId: 2,
    pointerType: 'mouse',
    buttons: 1,
  });
  expect(screen.getByTestId('hover-slot')).toHaveStyle('left: 50%');
});

it('creates a range by dragging on a zone row', async () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const axis = buildAxis('Europe/Madrid', '2026-11-05', '24h');
  const onSetFocus = vi.fn();
  const onSetRange = vi.fn();
  const onRangeChange = vi.fn();
  const { container } = render(Board, {
    props: {
      axis,
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
      onSetFocus,
      onSetRange,
      onRangeChange,
    },
  });
  const timeline = container.querySelector<HTMLElement>(
    '[data-testid="row-Europe/Madrid"] [data-row-timeline]',
  );
  if (!timeline) throw new Error('timeline missing');
  timeline.getBoundingClientRect = () => ({
    left: 0,
    width: 240,
    top: 0,
    height: 56,
    right: 240,
    bottom: 56,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  await fireEvent.pointerDown(timeline, {
    clientX: 60,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
  });
  await fireEvent.pointerMove(window, { clientX: 180, pointerType: 'mouse', buttons: 1 });
  await fireEvent.pointerUp(window, {
    clientX: 180,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
  });

  expect(onSetFocus).toHaveBeenCalledWith(axis.startMs + 6 * 3_600_000);
  expect(onRangeChange).toHaveBeenCalled();
  expect(onSetRange).toHaveBeenCalledWith(
    axis.startMs + 6 * 3_600_000,
    axis.startMs + 18 * 3_600_000,
  );
});

it('marks the home current hour cell with the home header tint', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T11:24:00Z'),
      followNow: true,
      range: null,
      settings,
    },
  });

  const cell = within(screen.getByTestId('row-Europe/Madrid')).getByTestId('home-current-cell');
  expect(cell).toHaveClass('border-home-accent');
  expect(cell).toHaveClass('border-2');
  expect(cell).toHaveStyle('left: 50.0000%');
  expect(cell).toHaveStyle('width: 4.1667%');
  expect(container.querySelectorAll('[data-testid="home-current-cell"]')).toHaveLength(1);
});

it('hides the home current hour cell when now is outside the window', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  const { container } = render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-06', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-06T12:00:00Z'),
      nowMs: at('2026-11-05T11:24:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });

  expect(container.querySelector('[data-testid="home-current-cell"]')).toBeNull();
});

it('aligns the home current hour cell to a half-hour DST leap', () => {
  const settings = createDefaultSettings('Australia/Lord_Howe');
  render(Board, {
    props: {
      axis: buildAxis('Australia/Lord_Howe', '2026-10-04', '24h'),
      zones: settings.zones,
      homeZone: 'Australia/Lord_Howe',
      focusMs: at('2026-10-03T15:45:00Z'),
      nowMs: at('2026-10-03T15:45:00Z'),
      followNow: true,
      range: null,
      settings,
    },
  });

  const cell = within(screen.getByTestId('row-Australia/Lord_Howe')).getByTestId(
    'home-current-cell',
  );
  expect(cell).toHaveStyle('left: 8.5106%');
  expect(cell).toHaveStyle('width: 2.1277%');
});

it('hides the zero relative offset for the home zone', () => {
  const settings = createDefaultSettings('Europe/Madrid');
  render(Board, {
    props: {
      axis: buildAxis('Europe/Madrid', '2026-11-05', '24h'),
      zones: settings.zones,
      homeZone: 'Europe/Madrid',
      focusMs: at('2026-11-05T12:00:00Z'),
      nowMs: at('2026-11-05T12:00:00Z'),
      followNow: false,
      range: null,
      settings,
    },
  });
  expect(
    within(screen.getByTestId('row-Europe/Madrid')).queryByTestId('relative-offset'),
  ).toBeNull();
  expect(
    within(screen.getByTestId('row-Europe/Moscow')).getByTestId('relative-offset'),
  ).toHaveTextContent('+2h');
});

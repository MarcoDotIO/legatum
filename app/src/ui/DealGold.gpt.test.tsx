// @vitest-environment happy-dom
// UI tests for the 10-turn Gold per turn (GPT) controls in DealGold and goldTerm.
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DealGold, goldTerm } from './DiplomacyPanel';
import type { PeaceProposal, PlayerView } from '../types';

let container: HTMLDivElement, root: Root;

const mockView = (gold: number, gpt: number): PlayerView => ({
  team: 0,
  me: 0,
  economy: { gold, gold_per_turn: { total: gpt, parts: [] } },
  players: [
    { id: 0, team: 0, alive: true, faction: 'Rome', name: 'Ada' },
    { id: 1, team: 1, alive: true, faction: 'Sparta', name: 'Bo' },
  ],
  diplomacy: { deals: true, proposals: [], relations: [], actions: [], queued: [], superseded: [], peace_cooldowns: [], legacy: false },
}) as unknown as PlayerView;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it('renders GPT mode buttons, updates GPT via stepper, and enforces solvency cap forecast', () => {
  const captured: number[] = [];
  function Harness({ netGpt }: { netGpt: number }) {
    const [gold, setGold] = useState(0);
    const [gpt, setGpt] = useState(0);
    return (
      <DealGold
        view={mockView(100, netGpt)}
        orders={[]}
        gold={gold}
        onChange={setGold}
        goldPerTurn={gpt}
        onGptChange={(v) => {
          captured.push(v);
          setGpt(v);
        }}
      />
    );
  }

  act(() => root.render(<Harness netGpt={12} />));
  const gptGroup = container.querySelector('[data-testid=deal-gpt]')!;
  expect(gptGroup).toBeTruthy();

  const btn = (label: string) =>
    [...gptGroup.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === label)!;

  act(() => btn('You pay').click());
  expect(captured.at(-1)).toBe(5);
  expect(container.querySelector('[data-testid=deal-gpt-forecast]')!.textContent).toContain(
    'You pay 5 Gold a turn for 10 turns (50 total). You have 12 Gold a turn to spare.',
  );

  // Step up twice (+5 each -> 15 GPT) to exceed net GPT cap of 12.
  const more = gptGroup.querySelector<HTMLButtonElement>('button[aria-label="5 Gold more"]')!;
  act(() => more.click());
  act(() => more.click());
  expect(captured.at(-1)).toBe(15);
  const forecast = container.querySelector('[data-testid=deal-gpt-forecast]')!;
  expect(forecast.getAttribute('role')).toBe('alert');
  expect(forecast.textContent).toContain('You have 12 Gold a turn to spare, so offer at most 12.');

  // Switching to "You ask" flips sign to -15 without error.
  act(() => btn('You ask').click());
  expect(captured.at(-1)).toBe(-15);
  expect(container.querySelector('[data-testid=deal-gpt-forecast]')!.textContent).toContain(
    'They pay you 15 Gold a turn for 10 turns (150 total).',
  );
});

it('goldTerm formats both lump-sum Gold and 10-turn GPT from the viewer perspective', () => {
  const v = mockView(100, 10);
  const p: PeaceProposal = {
    id: 1,
    kind: 'Peace',
    from: 1,
    to: 0,
    proposer: 1,
    created_turn: 1,
    respond_by: 3,
    relation_version: 0,
    gold: 50,
    gold_per_turn: -8,
  };
  expect(goldTerm(p, v)).toEqual([
    { tone: 'gain', text: 'You get 50 Gold.', icon: 'yield-gold' },
    { tone: 'cost', text: 'You pay 8 Gold a turn for 10 turns.', icon: 'yield-gold' },
  ]);
});

it('clearing an amount box leaves it empty, so retyping 50 as 30 gives 30, not 130; the mode buttons set it again', () => {
  const gold: number[] = [], gpt: number[] = [];
  function Harness() {
    const [g, setG] = useState(50);
    const [p, setP] = useState(5);
    return <DealGold view={mockView(100, 12)} orders={[]} gold={g} onChange={(v) => { gold.push(v); setG(v); }}
      goldPerTurn={p} onGptChange={(v) => { gpt.push(v); setP(v); }} />;
  }
  act(() => root.render(<Harness />));
  const box = (label: string) => container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
  const type = (label: string, value: string) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box(label), value);
    box(label).dispatchEvent(new Event('input', { bubbles: true }));
  });

  type('Gold you pay', '');
  expect(box('Gold you pay').value).toBe('');
  type('Gold you pay', '3');
  type('Gold you pay', '30');
  expect(box('Gold you pay').value).toBe('30');
  expect(gold.at(-1)).toBe(30);
  // Switching to "You ask" keeps the amount and shows it.
  const deal = container.querySelector('[data-testid=deal-gold]')!;
  act(() => [...deal.querySelectorAll<HTMLButtonElement>('.deal-gold-modes > button')].find((b) => b.textContent === 'You ask')!.click());
  expect(gold.at(-1)).toBe(-30);
  expect(box('Gold you ask for').value).toBe('30');

  type('Gold a turn you pay', '');
  expect(box('Gold a turn you pay').value).toBe('');
  type('Gold a turn you pay', '1');
  type('Gold a turn you pay', '10');
  expect(box('Gold a turn you pay').value).toBe('10');
  expect(gpt.at(-1)).toBe(10);

  // Leaving a box at 0 or empty shows the amount the offer still carries.
  const leave = (label: string) => act(() => { box(label).dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
  type('Gold you ask for', '0');
  leave('Gold you ask for');
  expect(box('Gold you ask for').value).toBe('30');
  expect(gold.at(-1)).toBe(-30);
  type('Gold a turn you pay', '');
  leave('Gold a turn you pay');
  expect(box('Gold a turn you pay').value).toBe('10');
});

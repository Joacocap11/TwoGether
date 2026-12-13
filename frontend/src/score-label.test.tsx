// @vitest-environment jsdom
// Restaurants show two independent per-user scores (food = Dish.score, place = Rating.score).
// This asserts each renders under its own distinct Spanish label, pointing at its own value,
// using the same Score component the restaurant form/detail views render them with.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Score } from './components';

describe('restaurant food vs place score labels', () => {
  it('renders the food score under "Puntuación comida de {name}" with its own value', () => {
    const html = renderToStaticMarkup(
      <Score person="Joaco" value={7} onChange={() => {}} label="Puntuación comida de Joaco" />
    );
    expect(html).toContain('Puntuación comida de Joaco');
    expect(html).not.toContain('Puntuación lugar de Joaco');
  });

  it('renders the place score under "Puntuación lugar de {name}" with its own, different value', () => {
    const html = renderToStaticMarkup(
      <Score person="Joaco" value={9} onChange={() => {}} label="Puntuación lugar de Joaco" />
    );
    expect(html).toContain('Puntuación lugar de Joaco');
    expect(html).not.toContain('Puntuación comida de Joaco');
  });

  it('keeps the two scores distinguishable when both are rendered for the same person', () => {
    const food = renderToStaticMarkup(
      <Score person="Selena" value={5} onChange={() => {}} label="Puntuación comida de Selena" />
    );
    const place = renderToStaticMarkup(
      <Score person="Selena" value={8} onChange={() => {}} label="Puntuación lugar de Selena" />
    );
    // Both scores are pressed on their respective "selected" button (the "on" class marks the value).
    expect(food).toContain('aria-label="5 de 10" aria-pressed="true" class="on"');
    expect(place).toContain('aria-label="8 de 10" aria-pressed="true" class="on"');
  });
});

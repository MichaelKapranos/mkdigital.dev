import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import Sidebar from '../src/global/tsx/sidebar.tsx';

function renderSidebar(location) {
  return renderToStaticMarkup(
    createElement(StaticRouter, { location }, createElement(Sidebar)),
  );
}

test('navigation links point to the main sections and mark the current section', () => {
  const html = renderSidebar('/projects');

  assert.match(html, /<a\b[^>]*href="\/"[^>]*>About<\/a>/);
  assert.match(html, /<a\b(?=[^>]*aria-current="page")(?=[^>]*href="\/projects")[^>]*>Projects<\/a>/);
  assert.match(html, /<a\b[^>]*href="\/accomplishments"[^>]*>Accomplishments<\/a>/);
});

test('the home link is not marked current on a project detail page', () => {
  const html = renderSidebar('/projects/pi-hole');

  assert.doesNotMatch(html, /<a\b(?=[^>]*aria-current="page")(?=[^>]*href="\/")[^>]*>About<\/a>/);
  assert.match(html, /<a\b(?=[^>]*aria-current="page")(?=[^>]*href="\/projects")[^>]*>Projects<\/a>/);
});

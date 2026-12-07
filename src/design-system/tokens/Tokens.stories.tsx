import type { Meta, StoryObj } from '@storybook/react-vite';
import tokens from './figma-tokens.json';

const slug = (name: string) =>
  name
    .replace('Concert Hall / ', '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

export default { title: 'Design system/Tokens', parameters: { width: 1100 } } satisfies Meta;

export const Colours: StoryObj = {
  render: () => (
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
      {Object.keys(tokens.semantic).map((name) => (
        <li key={name} className="caption">
          <span
            style={{
              display: 'block',
              height: 48,
              border: '1px solid var(--border-subtle)',
              background: `var(--${slug(name)})`,
            }}
          />
          {name}
        </li>
      ))}
    </ul>
  ),
};

export const Typography: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 20 }}>
      {tokens.text.map(({ n }) => (
        <p key={n} style={{ font: `var(--type-${slug(n)})`, letterSpacing: `var(--tracking-${slug(n)})` }}>
          {n.replace('Concert Hall / ', '')}
        </p>
      ))}
    </div>
  ),
};

export const Spacing: StoryObj = {
  render: () => (
    <ul style={{ display: 'grid', gap: 8 }}>
      {Object.entries(tokens.layout).map(([name, value]) => (
        <li key={name} className="caption">
          <span
            style={{
              display: 'inline-block',
              width: value,
              height: 12,
              marginRight: 8,
              background: 'var(--action-primary)',
            }}
          />
          {name}
        </li>
      ))}
    </ul>
  ),
};

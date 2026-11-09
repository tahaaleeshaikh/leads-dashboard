import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeverityBadge, StatusPill } from './badges';
import { ScoreBar, ScoreGauge, scoreTone } from './score-gauge';

describe('scoreTone', () => {
  it.each([
    [0, 'critical'],
    [49, 'critical'],
    [50, 'warning'],
    [79, 'warning'],
    [80, 'success'],
    [100, 'success'],
  ] as const)('maps %i to %s', (score, tone) => {
    expect(scoreTone(score)).toBe(tone);
  });
});

describe('ScoreGauge', () => {
  it('announces the score and its meaning, not just a colour', () => {
    render(<ScoreGauge score={42} label="Health score" />);
    expect(screen.getByRole('img', { name: 'Health score: 42 out of 100, poor' })).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('describes mid and high scores', () => {
    const { rerender } = render(<ScoreGauge score={65} />);
    expect(screen.getByRole('img', { name: /needs work/ })).toBeInTheDocument();
    rerender(<ScoreGauge score={92} />);
    expect(screen.getByRole('img', { name: /good/ })).toBeInTheDocument();
  });

  it('shows a dash when there is no score', () => {
    render(<ScoreGauge score={undefined} label="Health score" />);
    expect(screen.getByRole('img', { name: 'Health score: not available' })).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

describe('ScoreBar', () => {
  it('labels measured and unmeasured categories', () => {
    render(
      <>
        <ScoreBar label="SEO" score={84} />
        <ScoreBar label="Branding" score={undefined} />
      </>,
    );
    expect(screen.getByRole('img', { name: 'SEO: 84 out of 100' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Branding: not measured' })).toBeInTheDocument();
  });
});

describe('badges', () => {
  it('SeverityBadge always shows a text label with an icon', () => {
    const { container } = render(<SeverityBadge severity="critical" />);
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('StatusPill shows the human label', () => {
    render(<StatusPill status="meeting" />);
    expect(screen.getByText('Meeting')).toBeInTheDocument();
  });
});

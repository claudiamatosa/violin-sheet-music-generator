import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test } from 'vitest';
import { type OpenProject, ProjectContext, type ProjectStore, useOpenProject } from '@/core/project/projectStore';
import { sampleOpen } from '@/test/projects';
import { RequireProject } from './RequireProject';

const Title = () => <p>{useOpenProject().project.title}</p>;
const visitReview = (open?: OpenProject) => {
  const router = createMemoryRouter(
    [
      { path: '/', element: 'Import' },
      { element: <RequireProject />, children: [{ path: '/review', element: <Title /> }] },
    ],
    { initialEntries: ['/review'] },
  );
  render(
    <ProjectContext value={{ open } as ProjectStore}>
      <RouterProvider router={router} />
    </ProjectContext>,
  );
};

test('gives its pages the open song', () => {
  visitReview(sampleOpen());
  expect(screen.getByText('Winter Song')).toBeInTheDocument();
});

test('starts at import without one', () => {
  visitReview();
  expect(screen.getByText('Import')).toBeInTheDocument();
});

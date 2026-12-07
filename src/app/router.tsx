import { createHashRouter, Navigate } from 'react-router';
import { ImportPage } from '@/app/pages/import/ImportPage';
import { PracticePage } from '@/app/pages/practice/PracticePage';
import { ProcessingPage } from '@/app/pages/processing/ProcessingPage';
import { ReviewPage } from '@/app/pages/review/ReviewPage';
import type { Engine } from '@/core/engine/types';
import { CrashPage } from './components/CrashPage/CrashPage';
import { PATHS } from './paths';
import { RequireProject } from './RequireProject';
import { Root } from './Root';

/** Hash addresses, because GitHub Pages cannot send every path to the app. */
export const createRouter = (engine: Engine) =>
  createHashRouter([
    {
      element: <Root engine={engine} />,
      errorElement: <CrashPage />,
      children: [
        { path: PATHS.import, element: <ImportPage /> },
        { path: PATHS.processing, element: <ProcessingPage /> },
        {
          element: <RequireProject />,
          children: [
            { path: PATHS.review, element: <ReviewPage /> },
            { path: PATHS.practice, element: <PracticePage /> },
          ],
        },
        { path: '*', element: <Navigate to={PATHS.import} replace /> },
      ],
    },
  ]);

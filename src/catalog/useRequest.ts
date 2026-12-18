import { useEffect, useState } from 'react';
import { ApiError } from './api';

type Result<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string; code?: string }
  | { status: 'success'; data: T };

type Request<T> = (signal: AbortSignal) => Promise<T>;

export function errorMessage(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : 'Не удалось подключиться к API. Проверьте соединение и попробуйте снова.';
}

export function useRequest<T>(request: Request<T>, revision = 0) {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{
    request: Request<T>;
    revision: number;
    attempt: number;
    result: Result<T>;
  }>();

  useEffect(() => {
    const controller = new AbortController();

    function settle(result: Result<T>) {
      if (!controller.signal.aborted) {
        setResponse({ request, revision, attempt, result });
      }
    }

    request(controller.signal).then(
      (data) => settle({ status: 'success', data }),
      (error: unknown) => settle({
        status: 'error',
        message: errorMessage(error),
        code: error instanceof ApiError ? error.code : undefined,
      }),
    );

    return () => controller.abort();
  }, [request, revision, attempt]);

  const isCurrent = response?.request === request && response.revision === revision && response.attempt === attempt;
  const result: Result<T> = isCurrent ? response.result : { status: 'loading' };

  return { result, retry: () => setAttempt((current) => current + 1) };
}

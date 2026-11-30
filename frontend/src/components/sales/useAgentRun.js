import { useEffect, useState } from 'react';
import { errorText } from './salesUtils';
import { salesService } from '../../services/salesService';

const POLL_MS = 3000;
const isActive = (task) => task?.status === 'queued' || task?.status === 'running';

/**
 * One kind of agent run for a lead: starting it and following it to the end.
 * `onStarted` receives the new task; `onFinished` must reload the lead.
 */
export function useAgentRun({ task, start, onStarted, onFinished }) {
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [pollError, setPollError] = useState('');
  const taskId = task?.id;
  const running = isActive(task);

  useEffect(() => {
    if (!running) return undefined;
    let stopped = false;
    let timer;
    const poll = () => {
      salesService
        .getTask(taskId)
        .then(async (latest) => {
          if (stopped) return;
          setPollError('');
          if (!isActive(latest)) await onFinished();
        })
        .catch((e) => !stopped && setPollError(errorText(e)))
        // Keep going until the reloaded lead shows the run is over, which ends this effect.
        .finally(() => {
          if (!stopped) timer = setTimeout(poll, POLL_MS);
        });
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [running, taskId, onFinished]);

  const run = (input) => {
    setStarting(true);
    setStartError('');
    start(input)
      .then(onStarted, (e) => setStartError(errorText(e)))
      .finally(() => setStarting(false));
  };

  return {
    run,
    running,
    busy: starting || running,
    startError,
    pollError: running ? pollError : '',
    failure: task?.status === 'failed' ? task.error : '',
  };
}

import { useEffect, useState } from 'react';
import api from '../services/api';
import { Alert } from './UI';

// Warns when the website is not connected to the QueueBook server.
export default function ServerCheck() {
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    api.get('/health')
      .then((res) => setProblem(res.data?.app !== 'queuebook'))
      .catch(() => setProblem(true));
  }, []);
  if (!problem) return null;
  return (
    <div className="wrap">
      <Alert>
        The website cannot reach the QueueBook server. Close any older project that is still running,
        then run &quot;npm run dev&quot; inside this QueueBook folder.
      </Alert>
    </div>
  );
}

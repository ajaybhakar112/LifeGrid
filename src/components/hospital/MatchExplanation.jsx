import { Info } from 'lucide-react';

export default function MatchExplanation({ lines }) {
  return (
    <div className="card explain">
      <div className="card-header">
        <h2>Why this recommendation</h2>
        <Info size={16} />
      </div>
      <ul>
        {lines.map((l, i) => <li key={i}>{l}</li>)}
      </ul>
    </div>
  );
}
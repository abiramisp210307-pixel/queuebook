import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../services/useFetch';
import { Empty, Loaded, PageHead } from '../components/UI';
import { money } from '../services/format';

export default function Services() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const state = useFetch('/services');

  return (
    <>
      <PageHead title="Services">Choose a service, then pick a free time.</PageHead>
      <div className="wrap section">
        <Loaded state={state}>
          {(services) => {
            const categories = [...new Set(services.map((s) => s.category))];
            const shown = services.filter((s) => (!category || s.category === category) && s.name.toLowerCase().includes(search.toLowerCase()));
            return (
              <>
                <div className="filters">
                  <input placeholder="Search services" aria-label="Search services" value={search} onChange={(e) => setSearch(e.target.value)} />
                  <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">All categories</option>
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                {!shown.length && <Empty>No services found.</Empty>}
                <div className="grid">
                  {shown.map((s) => (
                    <article className="card" key={s._id}>
                      <span className="tag">{s.category}</span>
                      <h3>{s.name}</h3>
                      <p>{s.description}</p>
                      <p><strong>{money(s.price)}</strong> · {s.duration} min</p>
                      <Link className="btn" to={`/book?service=${s._id}`}>See available times</Link>
                    </article>
                  ))}
                </div>
              </>
            );
          }}
        </Loaded>
      </div>
    </>
  );
}

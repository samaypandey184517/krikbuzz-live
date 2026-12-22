import { useState } from 'react';
import FormField from '../auth/FormField.jsx';

const FORMAT_OVERS = {
  T20: '20',
  T10: '10',
  ODI: '50',
};

const INITIAL_FORM = {
  title: '',
  format: 'T20',
  totalOvers: '20',
  venue: '',
  homeName: '',
  homeShort: '',
  awayName: '',
  awayShort: '',
};

function CreateMatchForm({ onCreateDemoMatch }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'format' && FORMAT_OVERS[value]) {
        next.totalOvers = FORMAT_OVERS[value];
      }
      return next;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (statusMessage) setStatusMessage('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!formData.title.trim()) nextErrors.title = 'Match title is required.';
    if (!formData.venue.trim()) nextErrors.venue = 'Venue is required.';
    if (!formData.homeName.trim()) nextErrors.homeName = 'Home team name is required.';
    if (!formData.homeShort.trim() || formData.homeShort.trim().length > 4) {
      nextErrors.homeShort = 'Use 2–4 characters (e.g. IND).';
    }
    if (!formData.awayName.trim()) nextErrors.awayName = 'Away team name is required.';
    if (!formData.awayShort.trim() || formData.awayShort.trim().length > 4) {
      nextErrors.awayShort = 'Use 2–4 characters (e.g. AUS).';
    }

    const oversNum = Number(formData.totalOvers);
    if (!Number.isInteger(oversNum) || oversNum < 1 || oversNum > 50) {
      nextErrors.totalOvers = 'Total overs must be between 1 and 50.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatusMessage('');
      return;
    }

    const created = {
      id: `demo-${Date.now()}`,
      title: formData.title.trim(),
      format: formData.format,
      totalOvers: oversNum,
      venue: formData.venue.trim(),
      status: 'scheduled',
      teams: {
        home: {
          name: formData.homeName.trim(),
          shortName: formData.homeShort.trim().toUpperCase(),
        },
        away: {
          name: formData.awayName.trim(),
          shortName: formData.awayShort.trim().toUpperCase(),
        },
      },
    };

    onCreateDemoMatch?.(created);
    setStatusMessage(`Demo match "${created.title}" added to local Admin list (not saved to DB yet).`);
    setFormData(INITIAL_FORM);
    setErrors({});
  }

  return (
    <section
      aria-labelledby="create-match-heading"
      className="space-y-5 rounded-2xl border border-slate-800/90 bg-navy-850/90 p-5 shadow-card sm:p-6"
    >
      <div className="border-b border-slate-800/80 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
          Fixture Setup
        </p>
        <h2 id="create-match-heading" className="mt-1 text-lg font-bold text-white">
          Create New Match (Demo)
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField
          id="match-title"
          name="title"
          label="Match Title"
          value={formData.title}
          onChange={handleChange}
          placeholder="India vs England — 2nd T20I"
          error={errors.title}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="match-format"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Format
            </label>
            <select
              id="match-format"
              name="format"
              value={formData.format}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700/80 bg-navy-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
            >
              <option value="T20">T20</option>
              <option value="T10">T10</option>
              <option value="ODI">ODI</option>
              <option value="CUSTOM">CUSTOM</option>
            </select>
          </div>

          <FormField
            id="match-overs"
            name="totalOvers"
            label="Total Overs"
            type="number"
            value={formData.totalOvers}
            onChange={handleChange}
            placeholder="20"
            error={errors.totalOvers}
          />

          <FormField
            id="match-venue"
            name="venue"
            label="Venue"
            value={formData.venue}
            onChange={handleChange}
            placeholder="Narendra Modi Stadium"
            error={errors.venue}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <FormField
                id="home-name"
                name="homeName"
                label="Home Team"
                value={formData.homeName}
                onChange={handleChange}
                placeholder="India"
                error={errors.homeName}
              />
            </div>
            <FormField
              id="home-short"
              name="homeShort"
              label="Code"
              value={formData.homeShort}
              onChange={handleChange}
              placeholder="IND"
              error={errors.homeShort}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <FormField
                id="away-name"
                name="awayName"
                label="Away Team"
                value={formData.awayName}
                onChange={handleChange}
                placeholder="England"
                error={errors.awayName}
              />
            </div>
            <FormField
              id="away-short"
              name="awayShort"
              label="Code"
              value={formData.awayShort}
              onChange={handleChange}
              placeholder="ENG"
              error={errors.awayShort}
            />
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
          >
            {statusMessage}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-emerald-400"
          >
            Create Demo Match
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreateMatchForm;

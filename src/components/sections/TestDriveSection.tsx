import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CAR_VARIANTS } from '../../data/cars';
import { MagneticButton } from '../ui/MagneticButton';

export function TestDriveSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [model, setModel] = useState(CAR_VARIANTS[0].id);
  const [date, setDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <section
      id="test-drive"
      className="relative w-full min-h-[82vh] flex items-center py-16 md:py-24 px-4 sm:px-6 md:px-14 overflow-hidden border-t border-white/[0.06]"
    >
      {/* Full-bleed twilight Nordschleife track backdrop */}
      <img
        src="/src/assets/images/m4_track_cta_1798210416445.jpg"
        alt="BMW M4 Competition Coupé on Nürburgring track at dusk"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07080B]/95 via-[#07080B]/82 to-[#07080B]/60" />

      <div className="relative z-10 max-w-[1440px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6">
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#E22718] mb-3">
            08. Private Track Experience
          </p>
          <h2 className="font-display text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[0.98]">
            Command the apex in person.
          </h2>
          <p className="mt-5 text-base text-white/75 max-w-lg leading-relaxed">
            Reserve a curated driving session at your nearest BMW M Certified Centre. Experience the S58 inline-six, M Carbon bucket ergonomics, and adaptive M suspension firsthand.
          </p>
        </div>

        <div className="lg:col-span-6 lg:max-w-lg lg:ml-auto w-full border border-white/15 bg-[#0A0C10]/88 p-7 md:p-9">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#1C69D4] mx-auto" />
              <h3 className="font-display text-2xl font-bold text-white">
                Request Confirmed
              </h3>
              <p className="text-sm text-white/70">
                Thank you, {name}. A BMW M Specialist will reach out to <span className="text-white">{email}</span> to finalize your driving slot.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setDate('');
                }}
                className="mt-4 px-5 py-2.5 border border-white/20 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:border-[#1C69D4]"
              >
                Book Another Session
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <h3 className="font-display text-xl font-bold text-white">
                Book a Test Drive
              </h3>

              {error && (
                <div role="alert" className="text-xs text-[#ff6b6b] border border-[#E22718]/40 bg-[#E22718]/10 px-3 py-2">
                  {error}
                </div>
              )}

              <div className="relative">
                <input
                  id="td-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder=" "
                  className="peer w-full bg-transparent border-b border-white/25 py-2.5 text-base sm:text-sm text-white focus:border-[#1C69D4] focus:outline-none"
                />
                <label
                  htmlFor="td-name"
                  className="pointer-events-none absolute left-0 top-2.5 text-xs text-white/50 transition-all peer-focus:-top-3.5 peer-focus:text-[10px] peer-focus:text-[#1C69D4] peer-[:not(:placeholder-shown)]:-top-3.5 peer-[:not(:placeholder-shown)]:text-[10px]"
                >
                  Full Name
                </label>
              </div>

              <div className="relative">
                <input
                  id="td-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder=" "
                  className="peer w-full bg-transparent border-b border-white/25 py-2.5 text-base sm:text-sm text-white focus:border-[#1C69D4] focus:outline-none"
                />
                <label
                  htmlFor="td-email"
                  className="pointer-events-none absolute left-0 top-2.5 text-xs text-white/50 transition-all peer-focus:-top-3.5 peer-focus:text-[10px] peer-focus:text-[#1C69D4] peer-[:not(:placeholder-shown)]:-top-3.5 peer-[:not(:placeholder-shown)]:text-[10px]"
                >
                  Email Address
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="td-model" className="block text-[10px] uppercase tracking-[0.14em] text-white/50 mb-1">
                    Preferred Model
                  </label>
                  <select
                    id="td-model"
                    value={model}
                    onChange={(e) => setModel(e.target.value as typeof model)}
                    className="w-full min-h-[44px] bg-[#12151C] border border-white/15 px-3 py-2.5 text-base sm:text-xs text-white focus:border-[#1C69D4]"
                  >
                    {CAR_VARIANTS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="td-date" className="block text-[10px] uppercase tracking-[0.14em] text-white/50 mb-1">
                    Preferred Date
                  </label>
                  <input
                    id="td-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] bg-[#12151C] border border-white/15 px-3 py-2 text-base sm:text-xs text-white focus:border-[#1C69D4]"
                  />
                </div>
              </div>

              <MagneticButton
                type="submit"
                cursorLabel="SUBMIT"
                className="w-full py-3.5 bg-gradient-to-r from-[#1C69D4] via-[#0653B6] to-[#E22718] text-white text-xs font-bold uppercase tracking-[0.14em] hover:opacity-92 transition-opacity"
              >
                Request Driving Session
              </MagneticButton>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

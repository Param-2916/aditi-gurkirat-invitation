import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDown,
  Instagram,
  MapPin,
  MessageCircle,
  Music2,
  Navigation,
  Volume2,
  VolumeX,
} from 'lucide-react';
import './style.css';

const WEDDING = {
  bride: 'Aditi',
  groom: 'Gurkirat',
  date: '03 FEBRUARY 2027',
  weddingDate: new Date('2027-02-03T00:00:00+05:30').getTime(),
  goldenMoments: [
    { day: 'SUNDAY', date: '31', month: 'JANUARY 2027', name: 'Sundarkand', time: '10:00 AM', place: "At the family's residence." },
    { day: 'SUNDAY', date: '31', month: 'JANUARY 2027', name: 'Dinner & DJ', time: '7:00 PM', place: 'Jot Palace, Bunga Sahib.' },
  ],
  ceremony: { day: 'WEDNESDAY', date: '03', month: 'FEBRUARY 2027', name: 'Reception of Barat', time: '8:00 PM', place: 'The Raj Mahal Resort, Morinda, Punjab' },
  rsvpFamilies: ['Bassi Family', 'Bansal Family', 'Soni Family'],
  contacts: [
    { number: '+91 9417484818', whatsapp: '919417484818' },
    { number: '+91 9463838018', whatsapp: '919463838018' },
  ],
};
const MUSIC_VOLUME = 0.75;
const DATE_HOLD_MS = 1700;
const SCRATCH_FADE_MS = 560;
const assetUrl = (path) => `${import.meta.env.BASE_URL}${path}`;

function Monogram({ className = '' }) {
  const [imageAvailable, setImageAvailable] = useState(true);

  return imageAvailable ? (
    <img
      className={className}
      src={assetUrl('assets/ag-monogram.PNG')}
      alt="A plus G monogram"
      onError={() => setImageAvailable(false)}
    />
  ) : (
    <span className={`text-monogram ${className}`} aria-label="A plus G monogram">A<span>+</span>G</span>
  );
}

function ScratchPanel({ onReveal, onUserInteraction, revealed }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const previousPointRef = useRef(null);
  const revealedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const surface = canvas?.parentElement;
    const context = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !surface || !context) return undefined;

    const paintSurface = () => {
      const { width, height } = surface.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalCompositeOperation = 'source-over';
      context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--antique-gold').trim();
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = 'destination-out';
    };

    const resizeObserver = new ResizeObserver(paintSurface);
    resizeObserver.observe(surface);
    paintSurface();
    return () => resizeObserver.disconnect();
  }, []);

  const getPoint = (event) => {
    const bounds = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };

  const scratchAt = (point) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const bounds = canvas.getBoundingClientRect();
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = Math.max(34, Math.min(bounds.width, bounds.height) * 0.2);
    const previous = previousPointRef.current || point;
    context.beginPath();
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    previousPointRef.current = point;
  };

  const checkRevealProgress = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || revealedRef.current) return;
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const stride = 8;
    let sampled = 0;
    let cleared = 0;
    for (let y = 3; y < canvas.height; y += stride) {
      for (let x = 3; x < canvas.width; x += stride) {
        sampled += 1;
        if (data[(y * canvas.width + x) * 4 + 3] < 128) cleared += 1;
      }
    }
    if (cleared / sampled >= 0.55) {
      revealedRef.current = true;
      onReveal();
    }
  };

  const handlePointerDown = (event) => {
    if (revealedRef.current) return;
    event.preventDefault();
    onUserInteraction();
    drawingRef.current = true;
    previousPointRef.current = getPoint(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    scratchAt(previousPointRef.current);
  };

  const handlePointerMove = (event) => {
    if (!drawingRef.current || revealedRef.current) return;
    scratchAt(getPoint(event));
  };

  const handlePointerEnd = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    previousPointRef.current = null;
    checkRevealProgress();
  };

  return (
    <div className={`scratch-panel intro-enter${revealed ? ' is-revealed' : ''}`}>
      <div className="scratch-date" aria-hidden={!revealed} aria-live="polite">
        <span>SAVE THE DATE</span>
        <strong>{WEDDING.date}</strong>
      </div>
      <canvas
        ref={canvasRef}
        className="scratch-surface"
        aria-hidden="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      />
      {!revealed && <span className="scratch-instruction">SCRATCH TO REVEAL</span>}
    </div>
  );
}

function Intro({ onEnter, onExitComplete, onUserInteraction, isLeaving }) {
  const [revealed, setRevealed] = useState(false);
  const revealStartedRef = useRef(false);
  const openTimerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(openTimerRef.current), []);

  const revealDate = () => {
    if (revealStartedRef.current) return;
    revealStartedRef.current = true;
    setRevealed(true);
    const fadeDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SCRATCH_FADE_MS;
    openTimerRef.current = window.setTimeout(onEnter, DATE_HOLD_MS + fadeDuration);
  };

  return (
    <section
      className={`intro-screen${isLeaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Wedding invitation"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'intro-exit') onExitComplete();
      }}
    >
      <div className="intro-frame">
        <p className="intro-wordmark">ADITI &amp; GURKIRAT <span>·</span> A WEDDING CELEBRATION</p>
        <Monogram className="intro-monogram" />
        <p className="intro-instruction">A celebration of love, family &amp; tradition</p>
        <ScratchPanel onReveal={revealDate} onUserInteraction={onUserInteraction} revealed={revealed} />
        {!revealed && (
          <button className="scratch-fallback" onClick={() => { onUserInteraction(); revealDate(); }}>
            Tap to reveal
          </button>
        )}
      </div>
    </section>
  );
}

function SiteHeader({ onToggleMusic, musicPlaying, isLocked }) {
  return (
    <header className="topbar" inert={isLocked}>
      <a href="#home" className="brand" aria-label={`${WEDDING.bride} and ${WEDDING.groom} home`}>
        <Monogram className="brand-mark" />
        <span>{WEDDING.bride} &amp; {WEDDING.groom}</span>
      </a>
      <nav aria-label="Main navigation">
        <a href="#invitation">Invitation</a>
        <a href="#events">Celebrations</a>
        <a href="#venue">Venue</a>
        <a href="#rsvp">RSVP</a>
      </nav>
      <button className="header-music" onClick={onToggleMusic} aria-label={musicPlaying ? 'Pause music' : 'Play music'}>
        <Music2 size={15} aria-hidden="true" /> <span>{musicPlaying ? 'Pause music' : 'Play music'}</span>
      </button>
    </header>
  );
}

function Hero({ isEntering }) {
  return (
    <section className={`hero${isEntering ? ' is-entering' : ''}`} id="home">
      <div className="hero-curtain hero-curtain-left" />
      <div className="hero-curtain hero-curtain-right" />
      <div className="haveli-door" aria-hidden="true"><div className="door-light" /></div>
      <div className="hero-inner">
        <p className="eyebrow">A CELEBRATION OF LOVE &amp; TRADITION</p>
        <div className="hero-monogram-frame">
          <Monogram className="hero-mark" />
        </div>
        <p className="hero-kicker">WITH THE BLESSINGS OF OUR FAMILIES</p>
        <h1>{WEDDING.bride} <span>&amp;</span> {WEDDING.groom}</h1>
        <div className="gold-rule" />
        <p className="hero-date">{WEDDING.date}</p>
        <a className="hero-scroll" href="#invitation">DISCOVER OUR STORY <ArrowDown size={14} aria-hidden="true" /></a>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, detail, titleId }) {
  return (
    <div className="section-heading">
      <p className="section-label">{eyebrow}</p>
      <span className="heading-star" aria-hidden="true">✧</span>
      <h2 id={titleId}>{title}</h2>
      {detail && <p className="section-detail">{detail}</p>}
    </div>
  );
}

function Invitation() {
  return (
    <section className="invitation section" id="invitation">
      <SectionHeading eyebrow="A FORMAL INVITATION" title="With joy in our hearts" detail={`Together with our families, we invite you to celebrate the wedding of ${WEDDING.bride} and ${WEDDING.groom}.`} />
      <article className="parchment-card">
        <div className="card-border">
          <p className="card-small-title">A CELEBRATION OF LOVE</p>
          <p className="card-subline">Together with their families</p>
          <Monogram className="card-monogram" />
          <h3>{WEDDING.bride} <span>&amp;</span> {WEDDING.groom}</h3>
          <div className="card-rule"><span aria-hidden="true">✧</span></div>
          <p className="card-inviting">request the pleasure of your company</p>
          <p className="card-date">{WEDDING.date}</p>
        </div>
      </article>
    </section>
  );
}

function Countdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = WEDDING.weddingDate - now;
  const values = remaining <= 0
    ? null
    : [
        ['DAYS', Math.floor(remaining / 86400000)],
        ['HOURS', Math.floor(remaining / 3600000) % 24],
        ['MINUTES', Math.floor(remaining / 60000) % 60],
        ['SECONDS', Math.floor(remaining / 1000) % 60],
      ];

  return (
    <section className="countdown-section section">
      <p className="section-label">UNTIL WE SAY “I DO”</p>
      {values ? (
        <div className="countdown" aria-label={`Countdown to ${WEDDING.date}`}>
          {values.map(([label, value]) => (
            <div className="count-unit" key={label}>
              <strong>{String(value).padStart(2, '0')}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      ) : <p className="countdown-passed">The celebrations are underway.</p>}
    </section>
  );
}

function Events() {
  return (
    <section className="events section" id="events">
      <SectionHeading eyebrow="SAVE THE DATES" title="Golden Moments" detail="Join us as we celebrate together with family." />
      <div className="moments-composition">
        <div className="moments-date" aria-label="Sunday 31 January 2027">
          <span>SUNDAY</span>
          <strong>31</strong>
          <span>JANUARY</span>
          <small>2027</small>
        </div>
        <div className="event-list">
          {WEDDING.goldenMoments.map((event, index) => (
            <article className="event-row" key={`${event.date}-${event.name}`}>
              <div className="event-time-rail"><span>{event.time}</span><i aria-hidden="true" /></div>
              <div className="event-info">
                <h3>{event.name}</h3>
                <p className="event-place"><MapPin size={14} aria-hidden="true" />{event.place}</p>
              </div>
              <span className="event-index">0{index + 1}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function WeddingJourney() {
  const ceremony = WEDDING.ceremony;

  return (
    <section className="journey-section section" aria-labelledby="journey-title">
      <SectionHeading eyebrow={`${ceremony.day} · ${ceremony.date} ${ceremony.month}`} title="Wedding Ceremony" detail={`Celebrate the arrival of the Barat at ${ceremony.place}.`} titleId="journey-title" />
      <div className="ceremony-composition">
        <div className="ceremony-date" aria-label="Wednesday 3 February 2027">
          <span>WEDNESDAY</span>
          <strong>{ceremony.date}</strong>
          <span>FEBRUARY</span>
          <small>2027</small>
        </div>
        <div className="journey-track">
          <article className="journey-stop">
            <span className="journey-time">{ceremony.time}</span>
            <span className="journey-marker" aria-hidden="true" />
            <h3>{ceremony.name}</h3>
            <p>{ceremony.place}</p>
          </article>
        </div>
      </div>
    </section>
  );
}

function Venue() {
  return (
    <section className="venue section" id="venue">
      <SectionHeading eyebrow="GATHER WITH US" title="The places that bring us together" />
      <div className="address-grid">
        <article className="address-block">
          <p className="section-label">GOLDEN MOMENTS · 31 JANUARY 2027</p>
          <h3>Jot Palace</h3>
          <p>Bunga Sahib</p>
          <a className="venue-directions" href="https://www.google.com/maps/search/?api=1&query=Jot+Palace+Bunga+Sahib" target="_blank" rel="noreferrer">
            <Navigation size={14} aria-hidden="true" /> View on Google Maps
          </a>
        </article>
        <article className="address-block address-featured">
          <p className="section-label">WEDDING VENUE</p>
          <h3>The Raj Mahal Resort</h3>
          <p>Morinda, Punjab</p>
          <a className="venue-directions" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('The Raj Mahal Resort, Morinda, Punjab')}`} target="_blank" rel="noreferrer">
            <Navigation size={14} aria-hidden="true" /> View on Google Maps
          </a>
        </article>
      </div>
    </section>
  );
}

function RSVP() {
  return (
    <section className="rsvp section" id="rsvp">
      <p className="section-label">R.S.V.P.</p>
      <h2>We would love to celebrate with you.</h2>
      <ul className="family-list">
        {WEDDING.rsvpFamilies.map((family) => <li key={family}>{family}</li>)}
      </ul>
      <div className="rsvp-actions">
        {WEDDING.contacts.map(({ number, whatsapp }) => (
          <a key={number} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
            <MessageCircle size={17} aria-hidden="true" /> {number}
          </a>
        ))}
      </div>
    </section>
  );
}

function Footer({ isLocked }) {
  return (
    <footer className="closing" inert={isLocked}>
      <div className="closing-rule" />
      <Monogram className="closing-mark" />
      <h2>{WEDDING.bride} <span>&amp;</span> {WEDDING.groom}</h2>
      <p className="closing-date">{WEDDING.date}</p>
      <p className="closing-note">With love and warmest wishes, from our families.</p>
      <div className="closing-rule closing-rule-bottom" />
      <small>A CELEBRATION OF LOVE</small>
    </footer>
  );
}

function StudioCredit({ isLocked }) {
  return (
    <section className="studio-credit" aria-label="Wedding film studio" inert={isLocked}>
      <h2>NATIONAL VIDEO</h2>
      <p className="studio-tagline">Wedding Films &amp; Creative Studio</p>
      <a href="https://www.instagram.com/national_video_aps?fqnt=cTh3bmd0eHhwbXB0&amp;utm_source=qr" target="_blank" rel="noreferrer">
        <Instagram size={14} aria-hidden="true" /> @national_video_aps
      </a>
      <p className="studio-closing">Capturing moments. Creating memories.</p>
    </section>
  );
}

function MusicControls({ audioRef, audioAvailable, onAudioError, onToggleMusic, musicPlaying, muted, setMuted, isLocked }) {
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioAvailable) return;
    audio.volume = MUSIC_VOLUME;
    audio.muted = muted;
  }, [audioRef, audioAvailable, muted]);

  return (
    <>
      <audio ref={audioRef} src={assetUrl('assets/music.mp3')} loop preload="none" onError={onAudioError} />
      <div className="audio-controls" aria-label="Background music controls" inert={isLocked}>
        <button onClick={onToggleMusic} disabled={!audioAvailable} aria-label={musicPlaying ? 'Pause background music' : 'Play background music'} title={audioAvailable ? (musicPlaying ? 'Pause music' : 'Play music') : 'Background music is not available'}>
          <Music2 size={17} aria-hidden="true" />
        </button>
        <button onClick={() => setMuted(!muted)} disabled={!audioAvailable} aria-label={muted ? 'Unmute background music' : 'Mute background music'} title={muted ? 'Unmute music' : 'Mute music'}>
          {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
        </button>
      </div>
    </>
  );
}

function App() {
  const [introVisible, setIntroVisible] = useState(true);
  const [introLeaving, setIntroLeaving] = useState(false);
  const transitionStartedRef = useRef(false);
  const musicStartAttemptedRef = useRef(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioAvailable, setAudioAvailable] = useState(true);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!introVisible) return undefined;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [introVisible]);

  useEffect(() => {
    const sections = document.querySelectorAll('.section, .closing, .studio-credit');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const enterInvitation = () => {
    if (transitionStartedRef.current) return;
    transitionStartedRef.current = true;
    setIntroLeaving(true);
  };

  const startMusic = () => {
    const audio = audioRef.current;
    if (!audio || !audioAvailable) return;
    audio.volume = MUSIC_VOLUME;
    audio.muted = muted;
    const playback = audio.play();
    if (playback) {
      playback.then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
    }
  };

  const startMusicAfterInteraction = () => {
    if (musicStartAttemptedRef.current) return;
    musicStartAttemptedRef.current = true;
    startMusic();
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio || !audioAvailable) return;
    if (musicPlaying) {
      audio.pause();
      setMusicPlaying(false);
    } else {
      startMusic();
    }
  };

  const openInvitation = () => {
    enterInvitation();
  };

  const completeIntroExit = () => {
    setIntroVisible(false);
    if (window.scrollY > 0) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
    }
  };

  return (
    <>
      {introVisible && <Intro onEnter={openInvitation} onExitComplete={completeIntroExit} onUserInteraction={startMusicAfterInteraction} isLeaving={introLeaving} />}
      <SiteHeader onToggleMusic={toggleMusic} musicPlaying={musicPlaying} isLocked={introVisible} />
      <main inert={introVisible}>
        <Hero isEntering={introLeaving} />
        <Invitation />
        <Countdown />
        <Events />
        <WeddingJourney />
        <Venue />
        <RSVP />
      </main>
      <Footer isLocked={introVisible} />
      <StudioCredit isLocked={introVisible} />
      <MusicControls
        audioRef={audioRef}
        audioAvailable={audioAvailable}
        onAudioError={() => {
          setAudioAvailable(false);
          setMusicPlaying(false);
        }}
        onToggleMusic={toggleMusic}
        musicPlaying={musicPlaying}
        muted={muted}
        setMuted={setMuted}
        isLocked={introVisible}
      />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
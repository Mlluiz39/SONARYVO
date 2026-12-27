import { useEffect, useState } from 'react';
import {
  Clock,
  Cloud,
  FolderOpen,
  HardDrive,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
} from 'lucide-react';
import { DEMO_TRACKS, PRODUCT_VERSION } from '../data/catalog';

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function HeroPlayerPreview() {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(84);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const track = DEMO_TRACKS[trackIndex];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= track.durationSec) {
          if (repeat) return 0;
          setTrackIndex((idx) => (idx + 1) % DEMO_TRACKS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, repeat, track.durationSec]);

  const handlePrev = () => {
    setTrackIndex((idx) => (idx - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length);
    setElapsed(0);
  };

  const handleNext = () => {
    setTrackIndex((idx) =>
      shuffle ? (idx + 2) % DEMO_TRACKS.length : (idx + 1) % DEMO_TRACKS.length
    );
    setElapsed(0);
  };

  return (
    <figure className="w-full max-w-[340px] bg-light-surface-container-low border border-light-outline-variant rounded-md p-4">
      {/* Android Cobalt Hi-Fi frame */}
      <div className="bg-dark-surface text-dark-on-surface border border-dark-outline-variant rounded-md overflow-hidden flex flex-col">
        {/* Status bar */}
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-dark-outline-variant/60 text-[11px] font-mono text-dark-on-surface-variant tabular-nums">
          <span>SONARYVO</span>
          <span>{track.format} · Local</span>
        </div>

        {/* Cover artwork */}
        <div className="p-4 pb-3">
          <div className="aspect-square w-full rounded overflow-hidden border border-dark-outline-variant/70 bg-dark-surface-container-low relative">
            {!imgFailed[track.id] ? (
              <img
                src={track.coverUrl}
                alt={`Capa do álbum ${track.album} de ${track.artist}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed((prev) => ({ ...prev, [track.id]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-dark-surface-container to-dark-surface-container-lowest p-4 text-center">
                <ListMusic size={28} className="text-dark-primary mb-2" />
                <span className="font-mono text-[12px] text-dark-on-surface-variant">
                  {track.album}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Track info */}
        <div className="px-4 pb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-title text-[17px] leading-6 font-medium text-dark-on-surface truncate">
              {track.title}
            </p>
            <p className="font-body text-[13px] text-dark-on-surface-variant truncate">
              {track.artist} · {track.album}
            </p>
          </div>
          <span className="font-mono text-[11px] text-dark-primary shrink-0 pt-1 tabular-nums">
            {track.bitrate.split(' · ')[0]}
          </span>
        </div>

        {/* Scrub bar */}
        <div className="px-4 pb-2 flex flex-col gap-1">
          <input
            type="range"
            min={0}
            max={track.durationSec}
            value={Math.min(elapsed, track.durationSec)}
            aria-label="Posição da reprodução"
            onChange={(e) => setElapsed(Number(e.target.value))}
            className="cobalt-slider w-full"
          />
          <div className="flex items-center justify-between font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
            <span>{formatTime(elapsed)}</span>
            <span>{formatTime(track.durationSec)}</span>
          </div>
        </div>

        {/* Transport controls */}
        <div className="px-4 pt-1 pb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShuffle((s) => !s)}
            aria-label="Alternar reprodução aleatória"
            aria-pressed={shuffle}
            className={`w-9 h-9 rounded flex items-center justify-center transition-colors duration-100 cursor-pointer ${
              shuffle
                ? 'text-dark-primary bg-dark-surface-container-high'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            <Shuffle size={16} />
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Faixa anterior"
              className="w-9 h-9 rounded flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-high transition-colors duration-100 cursor-pointer"
            >
              <SkipBack size={18} />
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pausar prévia' : 'Reproduzir prévia'}
              className="w-11 h-11 rounded bg-light-primary-container text-light-on-primary flex items-center justify-center hover:bg-light-primary transition-colors duration-100 cursor-pointer"
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Próxima faixa"
              className="w-9 h-9 rounded flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-high transition-colors duration-100 cursor-pointer"
            >
              <SkipForward size={18} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRepeat((r) => !r)}
            aria-label="Alternar repetição"
            aria-pressed={repeat}
            className={`w-9 h-9 rounded flex items-center justify-center transition-colors duration-100 cursor-pointer ${
              repeat
                ? 'text-dark-primary bg-dark-surface-container-high'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            <Repeat size={16} />
          </button>
        </div>

        {/* Mini footer tabs */}
        <div className="grid grid-cols-3 border-t border-dark-outline-variant/60 bg-dark-surface-container-lowest text-[11px] font-mono">
          <span className="py-2 text-center text-dark-primary border-t-2 border-dark-primary">
            Player
          </span>
          <span className="py-2 text-center text-dark-on-surface-variant">Fila (3)</span>
          <span className="py-2 text-center text-dark-on-surface-variant">Pastas</span>
        </div>
      </div>

      <figcaption className="mt-2.5 font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
        Prévia interativa do player Cobalt Hi-Fi — APK {PRODUCT_VERSION}.
      </figcaption>
    </figure>
  );
}

export function QueuePreview() {
  const [selectedId, setSelectedId] = useState(DEMO_TRACKS[0].id);
  const current = DEMO_TRACKS.find((t) => t.id === selectedId) || DEMO_TRACKS[0];

  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 md:p-6">
      <div className="bg-dark-surface text-dark-on-surface border border-dark-outline-variant rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-dark-outline-variant/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListMusic size={15} className="text-dark-primary" aria-hidden="true" />
            <span className="font-mono text-[12px] text-dark-on-surface">
              Fila de reprodução local
            </span>
          </div>
          <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
            MediaSession ativa
          </span>
        </div>

        <div className="divide-y divide-dark-outline-variant/50">
          {DEMO_TRACKS.map((track, idx) => {
            const active = track.id === current.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setSelectedId(track.id)}
                className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors duration-100 cursor-pointer ${
                  active ? 'bg-dark-surface-container-high' : 'hover:bg-dark-surface-container-low'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[12px] text-dark-on-surface-variant w-5 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <img
                    src={track.coverUrl}
                    alt={track.album}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-sm object-cover border border-dark-outline-variant/60 shrink-0"
                  />
                  <div className="min-w-0">
                    <p
                      className={`font-body text-[14px] leading-5 truncate ${
                        active ? 'text-dark-primary font-medium' : 'text-dark-on-surface'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="font-body text-[12px] text-dark-on-surface-variant truncate">
                      {track.artist} · {track.album}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono text-[12px] text-dark-on-surface tabular-nums">
                    {formatTime(track.durationSec)}
                  </p>
                  <p className="font-mono text-[11px] text-dark-on-surface-variant">
                    {track.format}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-4 py-2.5 bg-dark-surface-container-lowest border-t border-dark-outline-variant/70 flex items-center justify-between font-mono text-[11px] text-dark-on-surface-variant">
          <span className="truncate">Em foco: {current.title}</span>
          <span className="tabular-nums shrink-0">{current.bitrate}</span>
        </div>
      </div>
    </div>
  );
}

const EQ_BANDS = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'];
const EQ_PRESETS: Record<string, number[]> = {
  Plano: [0, 0, 0, 0, 0],
  Graves: [5, 3, 0, 1, 2],
  Voz: [-2, 1, 4, 3, 0],
};
const SPEEDS = ['0.5x', '1.0x', '1.25x', '1.5x', '2.0x'];
const TIMERS = ['Desl.', '15 min', '30 min', '45 min', '60 min'];

export function AudioControlPreview() {
  const [preset, setPreset] = useState<string>('Plano');
  const [gains, setGains] = useState<number[]>(EQ_PRESETS.Plano);
  const [speed, setSpeed] = useState<string>('1.0x');
  const [timer, setTimer] = useState<string>('30 min');

  const applyPreset = (name: string) => {
    setPreset(name);
    setGains([...EQ_PRESETS[name]]);
  };

  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 md:p-6">
      <div className="bg-dark-surface text-dark-on-surface border border-dark-outline-variant rounded-md p-4 md:p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dark-outline-variant/70">
          <div className="flex items-center gap-2">
            <Sliders size={15} className="text-dark-primary" aria-hidden="true" />
            <span className="font-mono text-[12px] text-dark-on-surface">
              Equalizador de 5 bandas
            </span>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Predefinições">
            {Object.keys(EQ_PRESETS).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => applyPreset(name)}
                className={`px-2.5 py-1 rounded-sm font-mono text-[11px] transition-colors duration-100 cursor-pointer ${
                  preset === name
                    ? 'bg-light-primary-container text-light-on-primary'
                    : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-3">
          {EQ_BANDS.map((band, index) => (
            <label key={band} className="flex flex-col items-center gap-2">
              <span className="font-mono text-[11px] text-dark-primary tabular-nums">
                {gains[index] > 0 ? `+${gains[index]}` : gains[index]} dB
              </span>
              <input
                type="range"
                min={-6}
                max={6}
                step={1}
                value={gains[index]}
                onChange={(e) => {
                  const next = [...gains];
                  next[index] = Number(e.target.value);
                  setPreset('Manual');
                  setGains(next);
                }}
                aria-label={`Ganho em ${band}`}
                className="cobalt-slider w-full"
              />
              <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums">
                {band}
              </span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-dark-outline-variant/70">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] text-dark-on-surface-variant">
              Velocidade de reprodução
            </span>
            <div className="flex flex-wrap gap-1">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded-sm font-mono text-[11px] tabular-nums transition-colors duration-100 cursor-pointer ${
                    speed === s
                      ? 'bg-light-primary-container text-light-on-primary'
                      : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] text-dark-on-surface-variant inline-flex items-center gap-1.5">
              <Clock size={12} aria-hidden="true" />
              Timer de pausa
            </span>
            <div className="flex flex-wrap gap-1">
              {TIMERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimer(t)}
                  className={`px-2 py-1 rounded-sm font-mono text-[11px] tabular-nums transition-colors duration-100 cursor-pointer ${
                    timer === t
                      ? 'bg-light-primary-container text-light-on-primary'
                      : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LibraryFoldersPreview() {
  const [query, setQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'TODAS' | 'FLAC' | 'MP3'>('TODAS');

  const filtered = DEMO_TRACKS.filter((track) => {
    const matchesFormat = formatFilter === 'TODAS' || track.format === formatFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      track.title.toLowerCase().includes(q) ||
      track.artist.toLowerCase().includes(q) ||
      track.folder.toLowerCase().includes(q);
    return matchesFormat && matchesQuery;
  });

  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 md:p-6">
      <div className="bg-dark-surface text-dark-on-surface border border-dark-outline-variant rounded-md overflow-hidden">
        <div className="p-3 border-b border-dark-outline-variant/70 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[160px]">
            <Search
              size={14}
              className="text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar música ou pasta..."
              aria-label="Buscar na prévia da biblioteca"
              className="w-full pl-8 pr-3 py-1.5 bg-dark-surface-container-low border border-dark-outline-variant rounded-sm text-[13px] font-body text-dark-on-surface placeholder:text-dark-on-surface-variant/70 focus:outline-none focus:border-dark-primary"
            />
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Filtro de formato">
            {(['TODAS', 'FLAC', 'MP3'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-2.5 py-1.5 rounded-sm font-mono text-[11px] transition-colors duration-100 cursor-pointer ${
                  formatFilter === fmt
                    ? 'bg-light-primary-container text-light-on-primary'
                    : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-dark-outline-variant/50">
          {filtered.length > 0 ? (
            filtered.map((track) => (
              <div key={track.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FolderOpen
                    size={16}
                    className="text-dark-primary shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-body text-[14px] text-dark-on-surface truncate">
                      {track.title}
                    </p>
                    <p className="font-mono text-[11px] text-dark-on-surface-variant truncate">
                      {track.folder}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-dark-on-surface-variant shrink-0">
                  {track.format}
                </span>
              </div>
            ))
          ) : (
            <div className="px-4 py-6 text-center font-body text-[13px] text-dark-on-surface-variant">
              Nenhuma faixa encontrada para "{query}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CloudStoragePreview() {
  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 md:p-6">
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
        <div className="p-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <HardDrive
              size={18}
              className="text-light-primary mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-title text-[15px] font-medium text-light-on-surface">
                Armazenamento interno e cartão SD (SAF)
              </p>
              <p className="font-body text-[13px] text-light-on-surface-variant mt-0.5">
                Acesso persistente a pastas selecionadas diretamente no Android, sem duplicar arquivos.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container font-mono text-[12px] shrink-0">
            Ativo
          </span>
        </div>

        <div className="p-4 flex items-start justify-between gap-4 bg-light-surface-container-low/50">
          <div className="flex items-start gap-3">
            <Cloud
              size={18}
              className="text-light-on-surface-variant mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-title text-[15px] font-medium text-light-on-surface">
                Google Drive
              </p>
              <p className="font-body text-[13px] text-light-on-surface-variant mt-0.5">
                Leitura direta de pastas de áudio na nuvem para versões futuras do aplicativo.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant font-mono text-[12px] shrink-0">
            Em desenvolvimento
          </span>
        </div>
      </div>
    </div>
  );
}

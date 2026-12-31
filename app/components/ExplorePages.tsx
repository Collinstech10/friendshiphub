"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Gamepad2, Headphones, Video, Crown, Sparkles, Users, Music2, Dice5, MessageCircle, ShieldCheck, Search, ExternalLink, LoaderCircle, Film, Play } from "lucide-react";

type MovieResult = {
  id: number; title: string; description: string; poster: string | null;
  backdrop: string | null; year: string; rating: number | null; genres: string[];
};
type OpenFilm = { id: string; title: string; year: string; creator: string; description: string; poster: string; videoUrl: string; sourceUrl: string; licenseUrl: string; license: string };
type Props = {
  section: "Discover" | "Cinema" | "Games" | "Music" | "Hangouts" | "Premium";
  onCreateRoom: () => void;
  onSelectMovie: (movie: { id: number | string; videoUrl?: string; sourceUrl?: string; title: string; genre: string; year: string; rating: string; image: string; description: string }) => void;
};

const prompts = [
  "What's one memory with your friends you wish you could relive?",
  "Who in your circle would survive longest on a deserted island?",
  "What's a movie you can watch a hundred times?",
  "If your group had a reality show, what would it be called?",
  "What's one thing your friends don't know about you yet?"
];

export default function ExplorePages({ section, onCreateRoom, onSelectMovie }: Props) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [movieQuery, setMovieQuery] = useState("");
  const [movies, setMovies] = useState<MovieResult[]>([]);
  const [movieLoading, setMovieLoading] = useState(false);
  const [movieError, setMovieError] = useState("");
  const [openFilms, setOpenFilms] = useState<OpenFilm[]>([]);
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState("");
  const [openQuery, setOpenQuery] = useState("");

  useEffect(() => {
    if (section !== "Discover") return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setMovieLoading(true);
      setMovieError("");
      try {
        const response = await fetch(`/api/movies?q=${encodeURIComponent(movieQuery)}`, { signal: controller.signal });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Movie discovery is unavailable.");
        setMovies(payload.movies ?? []);
      } catch (error) {
        if (!controller.signal.aborted) setMovieError(error instanceof Error ? error.message : "Could not load movies.");
      } finally {
        if (!controller.signal.aborted) setMovieLoading(false);
      }
    }, movieQuery ? 350 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [section, movieQuery]);

  useEffect(() => {
    if (section !== "Cinema") return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setOpenLoading(true); setOpenError("");
      try { const response = await fetch(`/api/library?q=${encodeURIComponent(openQuery)}`, { signal: controller.signal }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Open-film catalogue unavailable."); setOpenFilms(data.films ?? []); }
      catch (error) { if (!controller.signal.aborted) setOpenError(error instanceof Error ? error.message : "Could not load films."); }
      finally { if (!controller.signal.aborted) setOpenLoading(false); }
    }, openQuery ? 400 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [section, openQuery]);

  const configs = {
    Cinema: { eyebrow: "FREE TO WATCH · OPEN FILM LIBRARY", title: "The classics are calling.", description: "Watch films whose item records declare an open licence, right here with your friends.", icon: Film },
    Discover: { eyebrow: "THE VYBORA COLLECTION", title: "Find your next favourite.", description: "Explore real movie listings, discover something new and invite your people to watch together.", icon: Film },
    Games: { eyebrow: "PLAY TOGETHER", title: "A little friendly chaos.", description: "Turn an ordinary hangout into a night your group will keep talking about.", icon: Gamepad2 },
    Music: { eyebrow: "SOUNDTRACK YOUR MOMENT", title: "One vibe. Your people.", description: "Find tracks and artists for the soundtrack to your next shared moment.", icon: Headphones },
    Hangouts: { eyebrow: "NO PLANS REQUIRED", title: "Just be here together.", description: "Open a room, bring your favourite people and let the conversation happen.", icon: Video },
    Premium: { eyebrow: "VYBORA PLUS", title: "Make more room for memories.", description: "More ways to host, personalise and bring your people together.", icon: Crown }
  } as const;
  const config = configs[section];
  const Icon = config.icon;

  return (
    <div className="content explore-page">
      <section className="explore-heading">
        <div>
          <div className="eyebrow">{config.eyebrow}</div>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
        </div>
        <div className="explore-orb"><Icon size={30}/></div>
      </section>

      {section === "Cinema" && <>
        <div className="api-search"><Search size={18}/><input value={openQuery} onChange={event => setOpenQuery(event.target.value)} placeholder="Search open-licensed films…"/>{openLoading && <LoaderCircle className="api-spinner" size={18}/>}</div>
        <div className="api-section-heading"><div><span className="eyebrow">OPEN FILM LIBRARY</span><h2>Watch together, for free.</h2></div><span className="api-source">Internet Archive</span></div>
        {openError ? <div className="api-state"><Film/><strong>Open cinema is unavailable</strong><p>{openError}</p></div> : openFilms.length ? <div className="api-movie-grid">{openFilms.map(film => <article className="api-movie-card" key={film.id}><button className="api-movie-poster" style={{backgroundImage:`linear-gradient(0deg,rgba(0,0,0,.78),transparent 55%),url("${film.poster}")`}} onClick={() => onSelectMovie({id:film.id,title:film.title,genre:film.license,year:film.year,rating:"Open licence",image:film.poster,description:film.description,videoUrl:film.videoUrl,sourceUrl:film.sourceUrl})}><span className="api-rating">OPEN</span><span className="api-poster-play"><Play size={17}/></span><strong>{film.title}</strong></button><div className="api-movie-meta"><span>{film.year || "Classic"}</span><small>{film.license}</small></div><a className="api-watch-button" href={film.sourceUrl} target="_blank" rel="noreferrer">Rights & source details <ExternalLink size={14}/></a></article>)}</div> : !openLoading && <div className="api-state"><Film/><strong>No matching open films found</strong><p>Try another title.</p></div>}
        <p className="api-attribution">Film links and declared licences come from Internet Archive. Licence metadata is not a substitute for legal verification in every territory.</p>
      </>}

      {section === "Discover" && <>
        <div className="api-search"><Search size={18}/><input value={movieQuery} onChange={e => setMovieQuery(e.target.value)} placeholder="Search movies by title…"/>{movieLoading && <LoaderCircle className="api-spinner" size={18}/>}</div>
        <div className="api-section-heading"><div><span className="eyebrow">{movieQuery ? "SEARCH RESULTS" : "TRENDING THIS WEEK"}</span><h2>{movieQuery ? "Your search." : "Popular right now."}</h2></div><span className="api-source">Powered by TMDB</span></div>
        {movieError ? <div className="api-state"><Film/><strong>Movie discovery needs setup</strong><p>{movieError}</p><a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">Get a TMDB API token <ExternalLink size={13}/></a></div> : movies.length ? <div className="api-movie-grid">{movies.map(movie => {
          const image = movie.poster ?? movie.backdrop;
          return <article className="api-movie-card" key={movie.id}>
            <button className="api-movie-poster" style={{backgroundImage:image ? `linear-gradient(0deg,rgba(0,0,0,.78),transparent 55%),url("${image}")` : "linear-gradient(135deg,#292036,#15121d)"}} onClick={() => onSelectMovie({id:movie.id,title:movie.title,genre:movie.genres.join(" · ") || "Movie",year:movie.year,rating:movie.rating?.toFixed(1) ?? "N/A",image:image ?? "",description:movie.description})} aria-label={`Create a room for ${movie.title}`}>
              <span className="api-rating">★ {movie.rating?.toFixed(1) ?? "—"}</span><span className="api-poster-play"><ArrowRight size={17}/></span><strong>{movie.title}</strong>
            </button>
            <div className="api-movie-meta"><span>{movie.year || "Release date TBA"}</span><small>{movie.genres.slice(0,2).join(" · ")}</small></div>
            <button className="api-watch-button" onClick={() => onSelectMovie({id:movie.id,title:movie.title,genre:movie.genres.join(" · ") || "Movie",year:movie.year,rating:movie.rating?.toFixed(1) ?? "N/A",image:image ?? "",description:movie.description})}>Create watch room <ArrowRight size={14}/></button>
          </article>;
        })}</div> : !movieLoading && <div className="api-state"><Film/><strong>No movies found</strong><p>Try another title or clear your search.</p></div>}
        <p className="api-attribution">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </>}

      {section === "Games" && <>
        <section className="explore-feature">
          <div className="explore-feature-copy">
            <span className="explore-kicker"><Sparkles size={14}/> QUICK GROUP GAME</span>
            <h2>How well do you <em>know your people?</em></h2>
            <p>Use a conversation starter to get the whole room talking. Take turns answering honestly.</p>
            <div className="prompt-card"><span>QUESTION {promptIndex + 1} / {prompts.length}</span><strong>{prompts[promptIndex]}</strong><button onClick={() => setPromptIndex((promptIndex + 1) % prompts.length)}>Next question <ArrowRight size={15}/></button></div>
          </div>
          <div className="explore-art game-art"><Dice5 size={74}/><span>GOOD<br/>TIMES</span></div>
        </section>
        <div className="explore-grid">
          <article className="explore-tile"><Gamepad2/><strong>Would you rather?</strong><p>Take turns choosing between two impossible options.</p><span>Conversation game · Ready to play</span></article>
          <article className="explore-tile"><MessageCircle/><strong>Most likely to…</strong><p>Find out who your friends think fits each funny prompt.</p><span>Group game · Coming next</span></article>
        </div>
      </>}

      {section === "Music" && <>
        <section className="explore-feature">
          <div className="explore-feature-copy">
            <span className="explore-kicker"><Music2 size={14}/> YOUR SHARED SOUNDTRACK</span>
            <h2>Every moment deserves <em>a soundtrack.</em></h2>
            <p>We're shaping a music experience that lets friends enjoy audio together without depending on a provider that limits shared playback.</p>
            <button className="primary-button" onClick={onCreateRoom}>Create a music room <ArrowRight size={16}/></button>
          </div>
          <div className="explore-art music-art"><Headphones size={76}/><span>ON<br/>REPEAT</span></div>
        </section>
        <div className="explore-note"><ShieldCheck size={17}/> Music provider integration is not enabled yet. No external music accounts, API keys or playback restrictions are required for this placeholder.</div>
      </>}

      {section === "Hangouts" && <>
        <section className="explore-feature">
          <div className="explore-feature-copy"><span className="explore-kicker"><Users size={14}/> YOUR PEOPLE, YOUR SPACE</span><h2>No agenda. <em>Just connection.</em></h2><p>Catch up face-to-face, share stories and spend time together from wherever you are.</p><button className="primary-button" onClick={onCreateRoom}>Open a hangout room <ArrowRight size={16}/></button></div>
          <div className="explore-art hangout-art"><Video size={76}/><span>HERE<br/>TOGETHER</span></div>
        </section>
        <div className="explore-grid"><article className="explore-tile"><Video/><strong>Video catch-up</strong><p>Bring your friends into a live room for a proper catch-up.</p><span>LiveKit rooms</span></article><article className="explore-tile"><MessageCircle/><strong>Room conversation</strong><p>Keep the chat going while everyone hangs out.</p><span>Chat in your room</span></article></div>
      </>}

      {section === "Premium" && <>
        <section className="premium-hero"><div className="premium-hero-icon"><Crown size={30}/></div><span className="explore-kicker">VYBORA PLUS</span><h2>More hosting. More memories.</h2><p>Free members can join rooms. Plus is designed for people who want to host more often and make every room their own.</p><div className="premium-benefits"><span><ShieldCheck/> Unlimited room hosting</span><span><Sparkles/> Personalised room themes</span><span><Users/> More ways to bring your circle together</span></div><button className="primary-button" disabled>Plus plans coming soon</button><small>No payment will be taken. Subscription checkout is not enabled yet.</small></section>
      </>}
    </div>
  );
}

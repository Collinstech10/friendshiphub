"use client";

import { useEffect, useMemo, useState } from "react";
import CommunityPanel from "@/app/components/CommunityPanel";
import WatchlistPanel from "@/app/components/WatchlistPanel";
import ExplorePages from "@/app/components/ExplorePages";
import {
  Bell, Bookmark, Clapperboard, Compass, Crown, Film, Gamepad2, Headphones,
  Heart, Home, MessageCircle, Mic2, MoreHorizontal, Play, Plus, Search,
  Send, Settings, Sparkles, Users, Video, Volume2, X, Zap
} from "lucide-react";

type Movie = { id?: number | string; videoUrl?: string; sourceUrl?: string; title: string; genre: string; year: string; rating: string; image: string; description: string };

const movies: Movie[] = [
  { title: "The Grand Escape", genre: "Adventure · Drama", year: "2025", rating: "8.4", image: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1000&q=85", description: "A breathtaking journey beyond the edge of the familiar." },
  { title: "Midnight in Paris", genre: "Romance · Comedy", year: "2024", rating: "8.1", image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1000&q=85", description: "One city, two hearts, and a night that changes everything." },
  { title: "After the Storm", genre: "Thriller · Mystery", year: "2025", rating: "7.9", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85", description: "Some secrets are better left beneath the surface." },
  { title: "Parallel", genre: "Sci-fi · Action", year: "2024", rating: "8.7", image: "https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=1000&q=85", description: "What if the life you wanted was one universe away?" },
];

const friends = [
  { name: "Maya", handle: "@mayaj", status: "Watching something", initials: "M", color: "rose" },
  { name: "Tobi", handle: "@tobiw", status: "Online now", initials: "T", color: "blue" },
  { name: "Zara", handle: "@zaras", status: "Online now", initials: "Z", color: "gold" },
];

export default function HomePage() {
  const [active, setActive] = useState("Home");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [showCreate, setShowCreate] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [roomCreated, setRoomCreated] = useState(false);
  const [roomName, setRoomName] = useState("Friday night cinema");
  const [roomMode, setRoomMode] = useState("Friends only");
  const [chat, setChat] = useState([
    { name: "Maya", text: "This is such a good pick 😭", time: "8:42" },
    { name: "You", text: "I told you to trust my taste 😂", time: "8:43" },
    { name: "Tobi", text: "Wait for the plot twist…", time: "8:44" },
  ]);
  const [message, setMessage] = useState("");
  const [savedMovies, setSavedMovies] = useState<string[]>([]);
  useEffect(() => { fetch("/api/watchlist", { cache: "no-store" }).then(r => r.ok ? r.json() : { watchlist: [] }).then(d => setSavedMovies((d.watchlist ?? []).map((x: { content_id: string }) => x.content_id))).catch(() => {}); }, []);
  const toggleWatchlist = async (movie: Movie) => {
    const id = movie.title;
    const saved = savedMovies.includes(id);
    const response = await fetch(saved ? `/api/watchlist?content_id=${encodeURIComponent(id)}` : "/api/watchlist", { method: saved ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: saved ? undefined : JSON.stringify({ content_id: id, title: movie.title, poster_url: movie.image }) });
    if (response.ok) setSavedMovies(current => saved ? current.filter(x => x !== id) : [...current, id]);
  };
  const genres = ["All", "Adventure", "Romance", "Thriller", "Sci-fi"];
  const filtered = useMemo(() => movies.filter(m => (m.title + " " + m.genre).toLowerCase().includes(query.toLowerCase()) && (genre === "All" || m.genre.toLowerCase().includes(genre.toLowerCase()))), [query, genre]);

  const startRoom = async (_movie?: Movie) => {
    const response = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: roomName.trim() || "Movie night", access: roomMode === "Anyone with invite link" ? "invite" : "friends" }),
    });
    const data = await response.json();
    if (!response.ok) {
      window.alert(data.error ?? "Could not create your room. Please try again.");
      return;
    }
    const movie = _movie ?? selectedMovie ?? movies[0];
    await fetch(`/api/rooms/${data.room.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: "__vybora_event__:" + JSON.stringify({ type: "movie_selected", movie: { id: movie.id, videoUrl: movie.videoUrl, sourceUrl: movie.sourceUrl, title: movie.title, genre: movie.genre, year: movie.year, rating: movie.rating, image: movie.image, description: movie.description } }) }),
    }).catch(() => null);
    setShowCreate(false);
    window.location.assign(`/rooms/${data.room.id}`);
  };
  const startActivityRoom = async () => {
    const purpose = active === "Music" ? "Music room" : "Hangout room";
    const response = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: purpose, access: "friends" }),
    });
    const data = await response.json();
    if (!response.ok) {
      window.alert(data.error ?? "Could not create your room. Please try again.");
      return;
    }
    window.location.assign(`/rooms/${data.room.id}`);
  };

  const sendMessage = () => {
    if (!message.trim()) return;
    setChat([...chat, { name: "You", text: message.trim(), time: "Now" }]);
    setMessage("");
  };

  const nav = [
    { label: "Home", icon: Home }, { label: "Discover", icon: Compass }, { label: "Cinema", icon: Film },
    { label: "Friends", icon: Users }, { label: "Messages", icon: MessageCircle },
    { label: "Watchlist", icon: Bookmark },
  ];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark">v</span><span>vybora<span className="brand-dot">.</span></span></a>
        <div className="workspace-label">YOUR SPACE</div>
        <nav className="nav-list">
          {nav.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); setRoomCreated(false); }}><Icon size={18}/><span>{label}</span>{label === "Messages" && <i className="nav-count">2</i>}</button>)}
        </nav>
        <div className="sidebar-divider"/>
        <div className="section-row"><span className="workspace-label">YOUR CIRCLES</span><button className="icon-button small" aria-label="Add circle"><Plus size={16}/></button></div>
        <button className="circle-link"><span className="circle-avatar pink">✦</span> The Day Ones <span className="online-dot"/></button>
        <button className="circle-link"><span className="circle-avatar purple">☾</span> Movie People</button>
        <button className="circle-link"><span className="circle-avatar orange">♡</span> Weekend Plans</button>
        <div className="sidebar-bottom">
          <div className="premium-card"><div className="premium-icon"><Crown size={16}/></div><strong>Make more moments.</strong><p>Unlock unlimited rooms with VYBORA Plus.</p><button onClick={() => setActive("Premium")}>Explore Plus <span>↗</span></button></div>
          <button className="profile-mini"><span className="user-avatar">C</span><span><strong>Collins</strong><small>Free member</small></span><MoreHorizontal size={18}/></button>
        </div>
      </aside>

      <section className="main-column">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">v</span> vybora<span className="brand-dot">.</span></div>
          <div className="breadcrumb"><span>YOUR SPACE</span><b>/</b>{active.toUpperCase()}</div>
          <div className="top-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search movies, friends…"/></label><button className="icon-button notification" aria-label="Notifications"><Bell size={18}/><i/></button><span className="user-avatar top-avatar">C</span></div>
        </header>

        {roomCreated && selectedMovie ? (
          <div className="content room-view">
            <div className="room-heading"><div><div className="eyebrow"><span className="live-pulse"/> LIVE ROOM · {roomName.toUpperCase()}</div><h1>Movie night, <em>together.</em></h1><p>Your friends are just a little closer tonight.</p></div><button className="outline-button" onClick={() => setShowInvite(true)}><Users size={16}/> Invite friends</button></div>
            <div className="watch-layout">
              <div className="player-column">
                <div className="movie-player" style={{ backgroundImage: `linear-gradient(0deg,rgba(5,5,10,.9),transparent 55%),url("${selectedMovie.image}")` }}>
                  <div className="player-top"><span className="live-tag"><i/> WATCH PARTY</span><span className="viewer-count"><Users size={14}/> 3 watching</span></div>
                  <div className="player-center"><button className="play-large" aria-label="Play preview"><Play fill="currentColor" size={26}/></button><span>Preview experience</span></div>
                  <div className="player-bottom"><div className="progress"><i/></div><div className="player-controls"><span>00:24 <small>/ 02:04:00</small></span><div><Volume2 size={17}/><span>HD</span><MoreHorizontal size={19}/></div></div></div>
                </div>
                <div className="room-film-meta"><div><h2>{selectedMovie.title}</h2><p>{selectedMovie.genre} <span>·</span> {selectedMovie.year} <span>·</span> ★ {selectedMovie.rating}</p></div><span className="sync-badge"><span/> Synced</span></div>
                <div className="participants"><div className="participant"><span className="friend-avatar rose">M</span><span>Maya<small>Mic on</small></span><Mic2 size={14}/></div><div className="participant"><span className="friend-avatar blue">T</span><span>Tobi<small>Camera on</small></span><Video size={14}/></div><div className="participant"><span className="friend-avatar gold">C</span><span>You<small>Mic on</small></span><Mic2 size={14}/></div></div>
                <div className="call-controls"><button className="control-button selected"><Mic2 size={18}/><span>Mic</span></button><button className="control-button"><Video size={18}/><span>Camera</span></button><button className="control-button"><Headphones size={18}/><span>Audio</span></button><button className="control-button leave" onClick={() => setRoomCreated(false)}><X size={18}/><span>Leave room</span></button></div>
                <div className="demo-note"><Sparkles size={15}/> This is a room preview. Connect a licensed movie source and LiveKit to enable real playback and calls.</div>
              </div>
              <aside className="chat-panel"><div className="chat-heading"><div><strong>Room chat</strong><small>Be in the moment</small></div><span className="chat-online"><i/> 3 here</span></div><div className="chat-messages">{chat.map((item, i) => <div className={item.name === "You" ? "chat-message mine" : "chat-message"} key={i}><span className={item.name === "Maya" ? "chat-avatar rose" : item.name === "Tobi" ? "chat-avatar blue" : "chat-avatar gold"}>{item.name[0]}</span><div><div className="chat-name">{item.name}<small>{item.time}</small></div><p>{item.text}</p></div></div>)}</div><div className="quick-reactions"><button onClick={() => setMessage("😂")}>😂</button><button onClick={() => setMessage("❤️")}>❤️</button><button onClick={() => setMessage("😭")}>😭</button><button onClick={() => setMessage("👀")}>👀</button><button onClick={() => setMessage("🔥")}>🔥</button></div><form className="chat-input" onSubmit={e => { e.preventDefault(); sendMessage(); }}><input value={message} onChange={e => setMessage(e.target.value)} placeholder="Say something…"/><button aria-label="Send message"><Send size={16}/></button></form></aside>
            </div>
          </div>
        ) : active === "Watchlist" ? (
          <WatchlistPanel />
        ) : active === "Friends" || active === "Messages" || active === "Rooms" ? (
          <CommunityPanel section={active as "Friends" | "Messages" | "Rooms"} onNavigate={setActive} />
        ) : active === "Discover" || active === "Cinema" || active === "Games" || active === "Music" || active === "Hangouts" || active === "Premium" ? (
          <ExplorePages
            section={active}
            onCreateRoom={startActivityRoom}
            onSelectMovie={(movie) => {
              setSelectedMovie(movie);
              setRoomName("Movie night: " + movie.title);
              setShowCreate(true);
            }}
          />
        ) : (
          <div className="content">
            <section className="welcome-row"><div><div className="eyebrow">THURSDAY, YOUR KIND OF NIGHT</div><h1>Good things are better <em>together.</em></h1><p>Your people are here. What are we doing?</p></div><button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17}/> Create a room</button></section>
            <section className="hero-banner"><div className="hero-image"/><div className="hero-shade"/><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> YOUR NEXT CORE MEMORY</div><h2>Same screen.<br/><em>Same moment.</em></h2><p>Movie nights hit different when your favourite people are there.</p><button className="hero-button" onClick={() => setActive("Cinema")}><Play size={15} fill="currentColor"/> Browse playable films</button></div><div className="hero-stamp"><span>GOOD TIMES</span><strong>∞</strong><span>TOGETHER</span></div></section>
            <section className="section-block"><div className="section-heading"><div><div className="eyebrow">MAKE IT A MOMENT</div><h2>Pick your kind of <em>together.</em></h2></div><button className="text-link" onClick={() => setActive("Discover")}>Explore all <span>↗</span></button></div><div className="activity-grid"><button className="activity-card movie" onClick={() => setActive("Cinema")}><span className="activity-icon"><Clapperboard size={20}/></span><strong>Movie date</strong><small>Press play, stay close.</small><span className="activity-arrow">↗</span></button><button className="activity-card game" onClick={() => setActive("Games")}><span className="activity-icon"><Gamepad2 size={20}/></span><strong>Game night</strong><small>A little friendly chaos.</small><span className="activity-arrow">↗</span></button><button className="activity-card music" onClick={() => setActive("Music")}><span className="activity-icon"><Headphones size={20}/></span><strong>Music room</strong><small>One playlist, all the feels.</small><span className="activity-arrow">↗</span></button><button className="activity-card hangout" onClick={() => setActive("Hangouts")}><span className="activity-icon"><Video size={20}/></span><strong>Just hang out</strong><small>No plans. Just people.</small><span className="activity-arrow">↗</span></button></div></section>
            <section className="section-block movie-section"><div className="section-heading"><div><div className="eyebrow">{active === "Discover" ? "THE VYBORA COLLECTION" : "TONIGHT'S LINEUP"}</div><h2>{active === "Discover" ? <>Find your next <em>favourite.</em></> : <>Something worth <em>watching.</em></>}</h2></div><button className="text-link" onClick={() => setActive("Discover")}>Browse movies <span>↗</span></button></div><div className="genre-filters" role="group" aria-label="Filter movies by genre">{genres.map(item => <button key={item} className={genre === item ? "genre-chip active" : "genre-chip"} onClick={() => setGenre(item)}>{item}</button>)}</div><div className="movie-grid">{filtered.map((movie, i) => <article className="movie-card" key={movie.title}><button className="poster" style={{ backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.68),transparent 60%),url("${movie.image}")` }} onClick={() => { setSelectedMovie(movie); setShowCreate(true); }}><span className="poster-rating">★ {movie.rating}</span><span className="poster-play"><Play fill="currentColor" size={17}/></span><span className="poster-number">0{i+1}</span></button><div className="movie-card-info"><div><strong>{movie.title}</strong><small>{movie.genre} · {movie.year}</small></div><button className={savedMovies.includes(movie.title) ? "icon-button small saved-bookmark" : "icon-button small"} aria-label={savedMovies.includes(movie.title) ? "Remove from watchlist" : "Add to watchlist"} onClick={() => toggleWatchlist(movie)}><Bookmark size={16} fill={savedMovies.includes(movie.title) ? "currentColor" : "none"}/></button></div></article>)}</div></section>
            <section className="bottom-grid"><div className="section-block friends-block"><div className="section-heading"><div><div className="eyebrow">YOUR PEOPLE</div><h2>Friends <em>around.</em></h2></div><button className="text-link" onClick={() => setActive("Friends")}>See all</button></div>{friends.map(friend => <div className="friend-row" key={friend.name}><span className={`friend-avatar ${friend.color}`}>{friend.initials}</span><div><strong>{friend.name}</strong><small>{friend.status}</small></div><button className="icon-button small" onClick={() => setShowInvite(true)}><MessageCircle size={16}/></button></div>)}</div><div className="invite-card"><div className="invite-orb"><Users size={22}/></div><div className="eyebrow">BETTER WITH YOUR PEOPLE</div><h3>Good times are<br/>meant to be shared.</h3><p>Your next favourite memory is one invite away.</p><button className="outline-button" onClick={() => setShowInvite(true)}>Invite your friends <span>↗</span></button></div></section>
          </div>
        )}
      </section>

      {showCreate && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowCreate(false); }}><div className="modal"><button className="modal-close" onClick={() => setShowCreate(false)}><X size={18}/></button><div className="modal-icon"><Clapperboard size={22}/></div><div className="eyebrow">BRING YOUR PEOPLE CLOSER</div><h2>Create a <em>movie room.</em></h2><p>Pick a film, invite your friends and make a night of it.</p><label className="field-label">ROOM NAME<input value={roomName} onChange={e => setRoomName(e.target.value)}/></label><label className="field-label">WHO CAN JOIN<select value={roomMode} onChange={e => setRoomMode(e.target.value)}><option>Friends only</option><option>Anyone with invite link</option></select></label><div className="modal-movie"><span className="modal-poster" style={{ backgroundImage: `url("${(selectedMovie ?? movies[0]).image}")` }}/><span><strong>{(selectedMovie ?? movies[0]).title}</strong><small>{(selectedMovie ?? movies[0]).genre}</small></span><button onClick={() => setSelectedMovie(movies[(movies.indexOf(selectedMovie ?? movies[0]) + 1) % movies.length])}>Change</button></div><button className="primary-button full" onClick={() => startRoom(selectedMovie ?? movies[0])}>Create room <span>→</span></button><div className="modal-footnote"><Crown size={13}/> Free members can join rooms. Unlimited room hosting is a VYBORA Plus benefit.</div></div></div>}
      {showInvite && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowInvite(false); }}><div className="modal invite-modal"><button className="modal-close" onClick={() => setShowInvite(false)}><X size={18}/></button><div className="modal-icon"><Users size={22}/></div><div className="eyebrow">MORE THE MERRIER</div><h2>Bring your <em>people.</em></h2><p>Share the room with friends who make everything better.</p><div className="invite-link"><span>vybora.app/room/FRIEND24</span><button onClick={() => navigator.clipboard?.writeText("https://vybora.app/room/FRIEND24")}>Copy link</button></div>{friends.map(friend => <div className="friend-row" key={friend.name}><span className={`friend-avatar ${friend.color}`}>{friend.initials}</span><div><strong>{friend.name}</strong><small>{friend.handle}</small></div><button className="invite-action" onClick={e => { e.currentTarget.textContent = "Invited ✓"; }}>Invite</button></div>)}</div></div>}
      <div className="mobile-nav">{nav.slice(0,4).map(({label,icon:Icon}) => <button key={label} className={active === label ? "selected" : ""} onClick={() => setActive(label)}><Icon size={19}/><span>{label}</span></button>)}<button onClick={() => setShowCreate(true)}><Plus size={20}/><span>Create</span></button></div>
    </main>
  );
}

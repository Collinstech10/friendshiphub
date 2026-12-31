"use client";

import { useEffect, useState } from "react";
import { Bookmark, Film, Trash2 } from "lucide-react";

type Item = { content_id: string; title: string; poster_url: string | null; created_at: string };
export default function WatchlistPanel() {
  const [items,setItems] = useState<Item[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  async function load() {
    setLoading(true); const r = await fetch("/api/watchlist",{cache:"no-store"}); const d=await r.json();
    if(r.ok) setItems(d.watchlist ?? []); else setError(d.error ?? "Could not load watchlist.");
    setLoading(false);
  }
  useEffect(()=>{void load();},[]);
  async function remove(id:string) {
    const r=await fetch(`/api/watchlist?content_id=${encodeURIComponent(id)}`,{method:"DELETE"});
    if(r.ok) setItems(old=>old.filter(x=>x.content_id!==id));
    else {const d=await r.json();setError(d.error ?? "Could not remove item.");}
  }
  return <div className="content community-content"><div className="community-heading"><div><div className="eyebrow">YOUR SPACE · WATCHLIST</div><h1>Save it for later.</h1><p>Your personal list of things you want to watch with your people.</p></div><span className="watchlist-count"><Bookmark size={15}/>{items.length} saved</span></div>{error && <div className="community-alert error">{error}</div>}{loading ? <div className="community-empty">Loading your watchlist…</div> : items.length ? <div className="saved-grid">{items.map(item=><article className="saved-card" key={item.content_id}><div className="saved-poster" style={{backgroundImage:item.poster_url ? `url("${item.poster_url}")` : "linear-gradient(135deg,#33253f,#15121c)"}}>{!item.poster_url && <Film size={24}/>}</div><div><strong>{item.title}</strong><small>Saved {new Date(item.created_at).toLocaleDateString()}</small></div><button className="mini-action" onClick={()=>remove(item.content_id)} aria-label={`Remove ${item.title}`}><Trash2 size={15}/></button></article>)}</div> : <div className="community-card watchlist-empty"><Bookmark size={25}/><strong>Your watchlist is waiting.</strong><p>Save a title from the home screen and it will show up here.</p></div>}</div>;
}

"use client";

import { useState } from "react";
import { ArrowRight, Gamepad2, Headphones, Video, Crown, Sparkles, Users, Music2, Dice5, MessageCircle, Play, ShieldCheck } from "lucide-react";

type Props = { section: "Games" | "Music" | "Hangouts" | "Premium"; onCreateRoom: () => void };

const prompts = [
  "What's one memory with your friends you wish you could relive?",
  "Who in your circle would survive longest on a deserted island?",
  "What's a movie you can watch a hundred times?",
  "If your group had a reality show, what would it be called?",
  "What's one thing your friends don't know about you yet?"
];

export default function ExplorePages({ section, onCreateRoom }: Props) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const configs = {
    Games: { eyebrow: "PLAY TOGETHER", title: "A little friendly chaos.", description: "Turn an ordinary hangout into a night your group will keep talking about.", icon: Gamepad2 },
    Music: { eyebrow: "SOUNDTRACK YOUR MOMENT", title: "One vibe. Your people.", description: "Set the mood for your next shared moment.", icon: Headphones },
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
            <p>Start a hangout and share a music link in the room chat. Native Spotify and Apple Music playback is not connected yet.</p>
            <button className="primary-button" onClick={onCreateRoom}>Create a music room <ArrowRight size={16}/></button>
          </div>
          <div className="explore-art music-art"><Headphones size={76}/><span>ON<br/>REPEAT</span></div>
        </section>
        <div className="explore-note"><ShieldCheck size={17}/> VYBORA does not host or stream copyrighted music. Share links to tracks you have access to.</div>
      </>}

      {section === "Hangouts" && <>
        <section className="explore-feature">
          <div className="explore-feature-copy">
            <span className="explore-kicker"><Users size={14}/> YOUR PEOPLE, YOUR SPACE</span>
            <h2>No agenda. <em>Just connection.</em></h2>
            <p>Catch up face-to-face, share stories and spend time together from wherever you are.</p>
            <button className="primary-button" onClick={onCreateRoom}>Open a hangout room <ArrowRight size={16}/></button>
          </div>
          <div className="explore-art hangout-art"><Video size={76}/><span>HERE<br/>TOGETHER</span></div>
        </section>
        <div className="explore-grid">
          <article className="explore-tile"><Video/><strong>Video catch-up</strong><p>Bring your friends into a live room for a proper catch-up.</p><span>LiveKit rooms</span></article>
          <article className="explore-tile"><MessageCircle/><strong>Room conversation</strong><p>Keep the chat going while everyone hangs out.</p><span>Chat in your room</span></article>
        </div>
      </>}

      {section === "Premium" && <>
        <section className="premium-hero">
          <div className="premium-hero-icon"><Crown size={30}/></div>
          <span className="explore-kicker">VYBORA PLUS</span>
          <h2>More hosting. More memories.</h2>
          <p>Free members can join rooms. Plus is designed for people who want to host more often and make every room their own.</p>
          <div className="premium-benefits"><span><ShieldCheck/> Unlimited room hosting</span><span><Sparkles/> Personalised room themes</span><span><Users/> More ways to bring your circle together</span></div>
          <button className="primary-button" disabled>Plus plans coming soon</button>
          <small>No payment will be taken. Subscription checkout is not enabled yet.</small>
        </section>
      </>}
    </div>
  );
}

import { useState, useEffect, useRef } from "react";
import { Home, PlusSquare, MessageCircle, User, Heart, Share2, LogOut, Send, ChevronLeft } from "lucide-react";

/* ---------- Backend adapter: swap these for Supabase/Firebase ---------- */
const mem = {};
const store = {
  async get(k, fallback) {
    try {
      const raw = window.storage ? (await window.storage.get(k))?.value : window["local" + "Storage"].getItem(k);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return mem[k] ?? fallback; }
  },
  async set(k, v) {
    mem[k] = v;
    try {
      const s = JSON.stringify(v);
      if (window.storage) await window.storage.set(k, s);
      else window["local" + "Storage"].setItem(k, s);
    } catch { /* quota or blocked: stays in memory */ }
  },
};
// Demo only. Real auth must happen on a server.
const hash = (s) => String([...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
const auth = {
  async signUp(id, password, name) {
    const users = await store.get("nk-users", {});
    if (users[id]) throw new Error("That account already exists. Log in instead.");
    users[id] = { id, name, bio: "New to the crew.", avatar: "", pw: hash(password) };
    await store.set("nk-users", users);
    await store.set("nk-session", id);
    return users[id];
  },
  async logIn(id, password) {
    const u = (await store.get("nk-users", {}))[id];
    if (!u || u.pw !== hash(password)) throw new Error("Those details don't match. Check them or sign up.");
    await store.set("nk-session", id);
    return u;
  },
  async current() {
    const id = await store.get("nk-session", null);
    return id ? (await store.get("nk-users", {}))[id] : null;
  },
  async update(u) {
    const users = await store.get("nk-users", {});
    await store.set("nk-users", { ...users, [u.id]: u });
  },
  logOut: () => store.set("nk-session", null),
};

/* ---------- Seed content ---------- */
const art = (a, b, t) =>
  "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><rect width='600' height='600' fill='${a}'/><circle cx='420' cy='180' r='110' fill='${b}'/><path d='M0 600L220 300L360 480L450 390L600 600Z' fill='#16151B'/><text x='32' y='64' fill='white' font-size='34' font-family='sans-serif'>${t}</text></svg>`);
const SEED_POSTS = [
  { id: "s1", uid: "s", author: "hoshi_draws", type: "image", url: art("#4c1d95", "#ff3d68", "Sunset at the hideout"), caption: "Drew this after the finale. I'm not okay.", tags: ["SliceOfLife"], likes: [], comments: [{ by: "ren", text: "The colors!!" }] },
  { id: "s2", uid: "s", author: "kaito.amv", type: "image", url: art("#0f3b57", "#c4b5fd", "Next episode hype"), caption: "Who's watching live this week?", tags: ["NewEpisode", "Action"], likes: [], comments: [] },
];
const ROOMS = ["General Crew", "Episode Talks", "Edits & Art"];
const DMS = ["hoshi_draws", "kaito.amv"];
const TAGS = ["Action", "SliceOfLife", "Edit", "NewEpisode"];

const field = "w-full rounded-xl px-4 py-3 bg-gray-800 text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-purple-400";
const btn = "rounded-xl px-4 py-3 font-bold text-white bg-purple-600 hover:bg-purple-500 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-white";
const display = { fontFamily: "'Dela Gothic One', sans-serif" };
const time = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function Avatar({ name, src }) {
  return src ? <img src={src} alt="" className="w-10 h-10 rounded-full object-cover flex-none" />
    : <div className="w-10 h-10 rounded-full bg-purple-700 flex items-center justify-center font-bold flex-none">{name[0].toUpperCase()}</div>;
}
const readFile = (f) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = rej;
  r.readAsDataURL(f);
});

function Auth({ onDone }) {
  const [signup, setSignup] = useState(false);
  const [method, setMethod] = useState("email");
  const [f, setF] = useState({ id: "", pw: "", name: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    const id = method === "email" ? f.id.trim().toLowerCase() : f.id.replace(/[\s()-]/g, "");
    if (method === "email" && !/^\S+@\S+\.\S+$/.test(id)) return setErr("Enter an email like you@example.com.");
    if (method === "phone" && !/^\+[1-9]\d{7,14}$/.test(id)) return setErr("Start with + and your country code.");
    if (f.pw.length < 8) return setErr("Use at least 8 characters for your password.");
    if (signup && f.name.trim().length < 2) return setErr("Add a display name (2+ characters).");
    try { onDone(signup ? await auth.signUp(id, f.pw, f.name.trim()) : await auth.logIn(id, f.pw)); }
    catch (e) { setErr(e.message); }
  };
  const enter = (e) => e.key === "Enter" && submit();
  return (
    <div className="max-w-sm mx-auto px-6 py-16 space-y-4">
      <h1 className="text-4xl" style={display}>Nakama</h1>
      <p className="text-gray-300 text-lg">{signup ? "Find your nakama." : "Welcome back to the crew."}</p>
      <div className="flex gap-2">
        {["email", "phone"].map((m) => (
          <button key={m} onClick={() => { setMethod(m); setF({ ...f, id: "" }); setErr(""); }} className={`flex-1 py-2 rounded-lg capitalize ${method === m ? "bg-gray-700" : "text-gray-400"}`}>{m}</button>
        ))}
      </div>
      {signup && <input className={field} placeholder="Display name" value={f.name} onChange={set("name")} onKeyDown={enter} />}
      <input className={field} type={method === "email" ? "email" : "tel"} placeholder={method === "email" ? "Email" : "+1 555 123 4567"} value={f.id} onChange={set("id")} onKeyDown={enter} />
      <input className={field} type="password" placeholder="Password" value={f.pw} onChange={set("pw")} onKeyDown={enter} />
      {err && <p role="alert" className="text-red-400 text-sm">{err}</p>}
      <button className={btn + " w-full"} onClick={submit}>{signup ? "Join the crew" : "Log in"}</button>
      <button className="w-full text-purple-300 text-sm" onClick={() => { setSignup(!signup); setErr(""); }}>
        {signup ? "Already in the crew? Log in" : "New here? Create an account"}
      </button>
    </div>
  );
}

function Post({ p, me, change }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const liked = p.likes.includes(me.id);
  const comment = () => {
    if (!text.trim()) return;
    change({ ...p, comments: [...p.comments, { by: me.name, text: text.trim() }] });
    setText("");
  };
  const share = async () => {
    const msg = `${p.author} on Nakama: ${p.caption}`;
    try {
      if (navigator.share) await navigator.share({ text: msg });
      else { await navigator.clipboard.writeText(msg); setNote("Copied"); }
    } catch { setNote("Couldn't share"); }
  };
  return (
    <article className="pb-4 border-b border-gray-800">
      <div className="flex items-center gap-3 p-3"><Avatar name={p.author} /><b>{p.author}</b></div>
      {p.type === "video"
        ? <video src={p.url} className="w-full max-h-screen bg-black" autoPlay muted loop playsInline controls preload="metadata" />
        : <img src={p.url} alt={p.caption} loading="lazy" className="w-full max-h-screen object-contain bg-black" />}
      <div className="flex gap-5 px-3 py-3">
        <button aria-label="Like" onClick={() => change({ ...p, likes: liked ? p.likes.filter((x) => x !== me.id) : [...p.likes, me.id] })} className={`flex gap-1 ${liked ? "text-red-500" : ""}`}>
          <Heart fill={liked ? "currentColor" : "none"} />{p.likes.length}
        </button>
        <button aria-label="Comments" className="flex gap-1" onClick={() => setOpen(!open)}><MessageCircle />{p.comments.length}</button>
        <button aria-label="Share" onClick={share}><Share2 /></button>
        <span className="text-sm text-gray-400">{note}</span>
      </div>
      <p className="px-3">{p.caption}</p>
      <p className="px-3 text-purple-300 text-sm">{p.tags.map((t) => "#" + t).join(" ")}</p>
      {open && (
        <div className="px-3 pt-3 space-y-2">
          {p.comments.length === 0 && <p className="text-gray-400 text-sm">Be the first of the crew to reply.</p>}
          {p.comments.map((c, i) => <p key={i} className="text-sm"><b>{c.by}</b> {c.text}</p>)}
          <div className="flex gap-2">
            <input className={field} placeholder="Add a comment" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && comment()} />
            <button className={btn} aria-label="Send comment" onClick={comment}><Send size={18} /></button>
          </div>
        </div>
      )}
    </article>
  );
}

function Upload({ me, publish }) {
  const [media, setMedia] = useState(null);
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState([]);
  const [err, setErr] = useState("");
  const pick = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const video = f.type.startsWith("video/");
    if (!video && !f.type.startsWith("image/")) return setErr("Choose a picture or a video.");
    if (f.size > (video ? 25e6 : 2e6)) return setErr(video ? "Keep clips under 25 MB." : "Keep images under 2 MB.");
    setErr("");
    setMedia({ type: video ? "video" : "image", url: video ? URL.createObjectURL(f) : await readFile(f) });
  };
  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl" style={display}>Share with the crew</h2>
      <label className="block border-2 border-dashed border-gray-600 rounded-2xl p-6 text-center cursor-pointer">
        {media ? (media.type === "video" ? <video src={media.url} muted autoPlay loop playsInline className="w-full" /> : <img src={media.url} alt="Preview" className="w-full" />) : "Choose fan art, a screenshot or a short clip"}
        <input type="file" accept="image/*,video/*" className="sr-only" onChange={pick} />
      </label>
      {err && <p role="alert" className="text-red-400 text-sm">{err}</p>}
      <textarea className={field} rows="3" placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {TAGS.map((t) => (
          <button key={t} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} className={`px-3 py-2 rounded-full ${tags.includes(t) ? "bg-purple-600" : "bg-gray-800"}`}>#{t}</button>
        ))}
      </div>
      <button className={btn + " w-full"} disabled={!media} onClick={() => publish({ ...media, id: "p" + Date.now(), uid: me.id, author: me.name, caption: caption.trim(), tags, likes: [], comments: [] })}>Post</button>
    </div>
  );
}

function Chat({ me }) {
  const [room, setRoom] = useState(null);
  const [all, setAll] = useState({});
  const [text, setText] = useState("");
  const end = useRef(null);
  const key = room && (DMS.includes(room) ? `dm:${me.id}:${room}` : room);
  const msgs = all[key] || [];
  useEffect(() => { store.get("nk-chat", {}).then(setAll); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs.length, room]);
  const send = () => {
    if (!text.trim()) return;
    const next = { ...all, [key]: [...msgs, { by: me.name, avatar: me.avatar, text: text.trim(), at: Date.now() }] };
    setAll(next); store.set("nk-chat", next); setText("");
  };
  const row = (r) => (
    <button key={r} onClick={() => setRoom(r)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-800 text-left">
      <Avatar name={r} /><span>{r}</span>
    </button>
  );
  if (!room) return (
    <div className="p-4">
      <h2 className="text-xl mb-2" style={display}>Nakama Hangouts</h2>
      {ROOMS.map(row)}
      <h3 className="font-bold mt-5 mb-1">Direct messages</h3>
      {DMS.map(row)}
    </div>
  );
  return (
    <div className="p-3 pb-20">
      <button className="flex items-center gap-1 font-bold mb-3" onClick={() => setRoom(null)}><ChevronLeft />{room}</button>
      {msgs.length === 0 && <p className="text-gray-400 text-center py-12">Quiet in here. Say hi to the crew.</p>}
      {msgs.map((m, i) => (
        <div key={i} className="flex gap-3 mb-3">
          <Avatar name={m.by} src={m.avatar} />
          <div><p className="text-sm"><b>{m.by}</b> <span className="text-gray-400">{time(m.at)}</span></p><p className="break-all">{m.text}</p></div>
        </div>
      ))}
      <div ref={end} />
      <div className="fixed bottom-16 inset-x-0 max-w-xl mx-auto flex gap-2 p-2 bg-gray-900">
        <input className={field} placeholder="Message" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
        <button className={btn} aria-label="Send" onClick={send}><Send size={18} /></button>
      </div>
    </div>
  );
}

function Profile({ me, save, posts, logOut }) {
  const [d, setD] = useState(me);
  const [saved, setSaved] = useState(false);
  const mine = posts.filter((p) => p.uid === me.id);
  const edit = (patch) => { setD({ ...d, ...patch }); setSaved(false); };
  return (
    <div className="p-4 space-y-3">
      <label className="flex items-center gap-3 cursor-pointer">
        <Avatar name={d.name || "?"} src={d.avatar} /><span className="text-purple-300">Change avatar (under 500 KB)</span>
        <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files[0]; if (f && f.size < 5e5) edit({ avatar: await readFile(f) }); }} />
      </label>
      <input aria-label="Display name" className={field} value={d.name} onChange={(e) => edit({ name: e.target.value })} />
      <textarea aria-label="Bio" className={field} value={d.bio} onChange={(e) => edit({ bio: e.target.value })} />
      <button className={btn + " w-full"} disabled={d.name.trim().length < 2} onClick={() => { save(d); setSaved(true); }}>{saved ? "Saved" : "Save profile"}</button>
      <h3 className="font-bold pt-3">Your posts</h3>
      {mine.length === 0 && <p className="text-gray-400">Nothing yet. Tap Post and show the crew what you've got.</p>}
      <div className="grid grid-cols-3 gap-1">
        {mine.map((p) => p.type === "video" ? <video key={p.id} src={p.url} muted playsInline className="aspect-square object-cover" /> : <img key={p.id} src={p.url} alt={p.caption} className="aspect-square object-cover" />)}
      </div>
      <button onClick={logOut} className="w-full flex justify-center gap-2 py-3 rounded-xl border border-red-500 text-red-400"><LogOut size={20} />Log Out</button>
    </div>
  );
}

export default function Nakama() {
  const [me, setMe] = useState(undefined);
  const [tab, setTab] = useState("Feed");
  const [posts, setPosts] = useState(SEED_POSTS);
  const [filter, setFilter] = useState("");
  useEffect(() => {
    auth.current().then((u) => setMe(u || null));
    store.get("nk-posts", SEED_POSTS).then(setPosts);
  }, []);
  const savePosts = (next) => {
    setPosts(next);
    // blob: URLs die on reload, so video posts last for this visit only
    store.set("nk-posts", next.filter((p) => !p.url.startsWith("blob:")));
  };
  const shown = posts.filter((p) => !filter || p.tags.includes(filter));
  return (
    <div className="min-h-screen bg-gray-900 text-white" style={{ fontFamily: "'Zen Kaku Gothic New', sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap');`}</style>
      {me === undefined ? <p className="p-8">Gathering the crew…</p> : !me ? <Auth onDone={(u) => { setMe(u); setTab("Feed"); }} /> : (
        <main className="max-w-xl mx-auto pb-20">
          {tab === "Feed" && (
            <div>
              <header className="p-3">
                <h1 className="text-2xl" style={display}>Nakama</h1>
                <p className="text-gray-400">Welcome back to the crew, {me.name}.</p>
                <div className="flex gap-2 overflow-x-auto pt-2">
                  {["", ...TAGS].map((t) => <button key={t} onClick={() => setFilter(t)} className={`flex-none px-3 py-1 rounded-full ${filter === t ? "bg-purple-600" : "bg-gray-800"}`}>{t ? "#" + t : "All"}</button>)}
                </div>
              </header>
              {shown.length === 0 && <p className="p-8 text-center text-gray-400">No posts here yet. Start the party.</p>}
              {shown.map((p) => <Post key={p.id} p={p} me={me} change={(n) => savePosts(posts.map((x) => (x.id === n.id ? n : x)))} />)}
            </div>
          )}
          {tab === "Post" && <Upload me={me} publish={(p) => { savePosts([p, ...posts]); setFilter(""); setTab("Feed"); }} />}
          {tab === "Chat" && <Chat me={me} />}
          {tab === "Profile" && <Profile me={me} posts={posts} save={(u) => { setMe(u); auth.update(u); }} logOut={async () => { await auth.logOut(); setMe(null); }} />}
          <nav className="fixed bottom-0 inset-x-0 h-16 max-w-xl mx-auto grid grid-cols-4 bg-gray-900 border-t border-gray-800">
            {[["Feed", Home], ["Post", PlusSquare], ["Chat", MessageCircle], ["Profile", User]].map(([n, Icon]) => (
              <button key={n} onClick={() => setTab(n)} className={`flex flex-col items-center justify-center text-xs ${tab === n ? "text-purple-400" : "text-gray-400"}`}><Icon />{n}</button>
            ))}
          </nav>
        </main>
      )}
    </div>
  );
}

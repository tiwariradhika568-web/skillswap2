import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import api from './services/api';
import VideoMeetingPage from './pages/VideoMeetingPage';
import './styles/app.css';
const Skills=({items=[]})=><div className="chips">{items.map(x=><span key={x._id||x.skill?._id}>{x.skill?.name||x.name}</span>)}</div>; const Avatar=({user})=><div className="avatar">{user?.profilePhoto?<img src={user.profilePhoto}/>:user?.name?.[0]}</div>;
function Nav({user,setUser}){const nav=useNavigate();return <header><Link to="/" className="brand">skill<span>swap</span></Link><nav><Link to="/">Discover</Link>{user&&<><Link to="/requests">Requests</Link><Link to="/profile">Profile</Link></>}{user?<button className="ghost" onClick={()=>{localStorage.removeItem('skillSwapToken');setUser(null);nav('/')}}>Logout</button>:<Link className="button" to="/login">Login</Link>}</nav></header>}
function Discover({user}){const [data,setData]=useState([]),[search,setSearch]=useState(''),[filter,setFilter]=useState(''),[loading,setLoading]=useState(true);const load=async()=>{setLoading(true);try{setData((await api.get('/users',{params:{search,availability:filter}})).data.data.users)}finally{setLoading(false)}};useEffect(()=>{load()},[]);return <main><section className="hero"><p className="eyebrow">LEARN • TEACH • CONNECT</p><h1>Trade what you know<br/><em>for what you want to learn.</em></h1><p>Meet curious people, share useful skills, and make learning more human.</p></section><form className="filters" onSubmit={e=>{e.preventDefault();load()}}><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a skill, e.g. React or Figma"/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Any availability</option><option value="ONLINE">Online</option><option value="OFFLINE">Offline</option><option value="Saturday">Weekends</option></select><button>Search</button></form><div className="section-title"><h2>People ready to swap</h2><span>{data.length} members</span></div>{loading?<p>Loading members…</p>:data.length?<div className="grid">{data.map(({user:member,...profile})=><article className="card" key={member._id}><div className="card-head"><Avatar user={member}/><div><h3>{member.name}</h3><small>{member.location||'Remote learner'} · ★ {profile.averageRating||'New'}</small></div></div><label>CAN TEACH</label><Skills items={profile.offered}/><label>WANTS TO LEARN</label><Skills items={profile.required}/><Link className="button wide" to={user?`/users/${member._id}`:'/login'}>View profile</Link></article>)}</div>:<div className="empty">No public profiles match this search.</div>}</main>}
function Auth({setUser,register=false}){const nav=useNavigate();const [form,setForm]=useState({name:'',email:'',password:'',location:''}),[error,setError]=useState('');const submit=async e=>{e.preventDefault();try{const r=await api.post(register?'/auth/register':'/auth/login',form);localStorage.setItem('skillSwapToken',r.data.data.token);setUser(r.data.data.user);nav('/')}catch(e){setError(e.response?.data?.message||'Something went wrong')}};return <main className="auth"><form className="panel" onSubmit={submit}><p className="eyebrow">WELCOME TO SKILLSWAP</p><h2>{register?'Create your profile':'Log in'}</h2>{register&&<input required placeholder="Your name" onChange={e=>setForm({...form,name:e.target.value})}/>}<input required type="email" placeholder="Email address" onChange={e=>setForm({...form,email:e.target.value})}/>{register&&<input placeholder="Location (optional)" onChange={e=>setForm({...form,location:e.target.value})}/>}<input required minLength="6" type="password" placeholder="Password" onChange={e=>setForm({...form,password:e.target.value})}/>{error&&<p className="error">{error}</p>}<button>{register?'Create account':'Log in'}</button><p>{register?'Already a member? ':'New here? '}<Link to={register?'/login':'/register'}>{register?'Log in':'Create an account'}</Link></p></form></main>}
function UserProfile({currentUser}) {
  const { id } = useParams();
  const nav = useNavigate();
  const [profile, setProfile] = useState(null);
  const [myOfferedSkills, setMyOfferedSkills] = useState([]);
  const [message, setMessage] = useState('');
  const [mine, setMine] = useState('');
  const [theirs, setTheirs] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setProfile(null);
    setMine('');
    setTheirs('');
    setError('');
    const requests = [api.get(`/users/${id}`)];
    if (currentUser?._id) requests.push(api.get(`/users/${currentUser._id}/offered-skills`));
    Promise.all(requests)
      .then(([profileResponse, offeredResponse]) => {
        setProfile(profileResponse.data.data);
        setMyOfferedSkills(offeredResponse?.data.data.offered || []);
      })
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load this profile.'));
  }, [id, currentUser?._id]);

  const send = async () => {
    try {
      await api.post('/swaps', { toUser: id, offeredSkill: mine, requestedSkill: theirs, message });
      nav('/requests');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to send the swap request.');
    }
  };

  if (error && !profile) return <main><div className="empty error">{error}</div></main>;
  if (!profile) return <main>Loading profile…</main>;
  const { user, offered, required, availability, ratings, averageRating } = profile;
  return <main className="profile"><section className="profile-hero"><Avatar user={user}/><div><p className="eyebrow">COMMUNITY MEMBER</p><h1>{user.name}</h1><p>{user.location||'Available online'} · ★ {averageRating||'New member'}</p></div></section><div className="profile-grid"><section className="panel"><h2>Skills</h2><label>CAN TEACH</label><Skills items={offered}/><label>WANTS TO LEARN</label><Skills items={required}/><label>AVAILABILITY</label>{availability.map(a=><p key={a._id}>{a.day}, {a.startTime}–{a.endTime} · {a.mode}</p>)}</section><section className="panel"><h2>Request a swap</h2><p>I’ll offer one of my skills in return for one of theirs.</p><select value={mine} onChange={e=>setMine(e.target.value)} disabled={!currentUser}><option value="">Choose your offered skill</option>{myOfferedSkills.map(x=><option key={x._id} value={x.skill._id}>{x.skill.name}</option>)}</select>{currentUser && !myOfferedSkills.length && <p className="error">Add an offered skill to your profile before requesting a swap.</p>}<select value={theirs} onChange={e=>setTheirs(e.target.value)}><option value="">Choose their wanted skill</option>{required.map(x=><option key={x._id} value={x.skill._id}>{x.skill.name}</option>)}</select><textarea placeholder="Introduce yourself and suggest a plan…" value={message} onChange={e=>setMessage(e.target.value)}/>{error && <p className="error">{error}</p>}<button disabled={!mine||!theirs} onClick={send}>Send request</button></section></div><section className="panel"><h2>Feedback</h2>{ratings?.length?ratings.map(r=><p key={r._id}>★ {r.rating} — “{r.review}” <small>by {r.fromUser.name}</small></p>):<p>No reviews yet.</p>}</section></main>}
function Requests({user}) {
  const [swaps, setSwaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/swaps');
      setSwaps(response.data.data.swaps || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load swap requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  const act = async (id, action) => {
    try {
      await api.patch(`/swaps/${id}/${action}`);
      load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update the request.');
    }
  };

  return <main><div className="section-title"><h1>Your swap requests</h1></div>{error && <div className="error">{error}</div>}{loading ? <p>Loading swap requests…</p> : swaps.length ? <div className="requests">{swaps.map(s => { const incoming = String(s.toUser._id) === String(user._id); return <article className="card request" key={s._id}><div><h3>{s.fromUser.name} ↔ {s.toUser.name}</h3><p><b>{s.offeredSkill.name}</b> for <b>{s.requestedSkill.name}</b></p><p>{s.message}</p><span className={`status ${s.status}`}>{s.status}</span>{s.status === 'ACCEPTED' && <MeetingForm swap={s} onSaved={load}/>}</div><div className="actions">{s.status === 'PENDING' && (incoming ? <><button onClick={() => act(s._id, 'accept')}>Accept</button><button className="ghost" onClick={() => act(s._id, 'reject')}>Reject</button></> : <button className="ghost" onClick={() => act(s._id, 'cancel')}>Cancel</button>)}{s.status === 'ACCEPTED' && <><Link className="button join-session" to={`/meeting/${s._id}`}>Join video session</Link><button onClick={() => act(s._id, 'complete')}>Mark complete</button></>}</div></article>})}</div> : <div className="empty">You don’t have any swap requests yet.</div>}</main>
}
function MeetingForm({ swap, onSaved }) {
  const [form, setForm] = useState({
    scheduledFor: swap.meeting?.scheduledFor ? new Date(swap.meeting.scheduledFor).toISOString().slice(0, 16) : '',
    mode: swap.meeting?.mode || 'ONLINE',
    platform: swap.meeting?.platform || '',
    location: swap.meeting?.location || '',
    notes: swap.meeting?.notes || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.patch(`/swaps/${swap._id}/meeting`, form);
      onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save meeting details.');
    } finally { setSaving(false); }
  };
  return <form className="meeting-form" onSubmit={save}>
    <strong>{swap.meeting?.scheduledFor ? 'Meeting details' : 'Plan your first session'}</strong>
    <input required name="scheduledFor" type="datetime-local" value={form.scheduledFor} onChange={change}/>
    <select name="mode" value={form.mode} onChange={change}><option value="ONLINE">Online</option><option value="OFFLINE">In person</option></select>
    {form.mode === 'ONLINE' ? <input required name="platform" value={form.platform} onChange={change} placeholder="Platform, e.g. Google Meet or Zoom"/> : <input required name="location" value={form.location} onChange={change} placeholder="Meeting location or landmark"/>}
    <textarea name="notes" value={form.notes} onChange={change} placeholder="Meeting notes, access link, or anything useful"/>
    {error && <p className="error">{error}</p>}
    <button disabled={saving}>{saving ? 'Saving…' : 'Save meeting details'}</button>
  </form>
}

function Profile({user,setUser}){const [profile,setProfile]=useState(null),[skills,setSkills]=useState([]),[newSkill,setNewSkill]=useState('');const load=()=>api.get(`/users/${user._id}`).then(r=>setProfile(r.data.data));useEffect(()=>{load();api.get('/skills').then(r=>setSkills(r.data.data.skills))},[]);if(!profile)return <main>Loading profile…</main>;const add=async(kind)=>{await api.post(`/users/${user._id}/${kind}-skills`,{skillId:newSkill});setNewSkill('');load()};const save=async()=>{const r=await api.put(`/users/${user._id}`,profile.user);setUser(r.data.data.user);load()};return <main className="profile"><h1>Edit your profile</h1><section className="panel"><input value={profile.user.name} onChange={e=>setProfile({...profile,user:{...profile.user,name:e.target.value}})}/><input value={profile.user.location||''} placeholder="Location" onChange={e=>setProfile({...profile,user:{...profile.user,location:e.target.value}})}/><label className="toggle"><input type="checkbox" checked={profile.user.isPublic} onChange={e=>setProfile({...profile,user:{...profile.user,isPublic:e.target.checked}})}/> Public profile</label><button onClick={save}>Save profile</button></section><section className="panel"><h2>Manage skills</h2><select value={newSkill} onChange={e=>setNewSkill(e.target.value)}><option value="">Select a skill</option>{skills.map(s=><option value={s._id}>{s.name}</option>)}</select><div className="actions"><button onClick={()=>add('offered')} disabled={!newSkill}>Add offered</button><button className="ghost" onClick={()=>add('required')} disabled={!newSkill}>Add wanted</button></div><label>YOUR OFFERED SKILLS</label><Skills items={profile.offered}/><label>YOUR WANTED SKILLS</label><Skills items={profile.required}/></section></main>}
function App(){const [user,setUser]=useState(null);useEffect(()=>{if(localStorage.getItem('skillSwapToken'))api.get('/auth/me').then(r=>setUser(r.data.data.user)).catch(()=>localStorage.removeItem('skillSwapToken'))},[]);return <BrowserRouter><Nav user={user} setUser={setUser}/><Routes><Route path="/" element={<Discover user={user}/>}/><Route path="/login" element={<Auth setUser={setUser}/>}/><Route path="/register" element={<Auth setUser={setUser} register/>}/><Route path="/users/:id" element={<UserProfile currentUser={user}/>}/><Route path="/requests" element={user?<Requests user={user}/>:<Auth setUser={setUser}/>}/><Route path="/meeting/:swapId" element={user?<VideoMeetingPage user={user}/>:<Auth setUser={setUser}/>}/><Route path="/profile" element={user?<Profile user={user} setUser={setUser}/>:<Auth setUser={setUser}/>}/></Routes></BrowserRouter>}export default App;

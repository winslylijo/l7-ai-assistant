import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Sparkles, Plus, Search, MessageSquare, PanelLeft, Send, Bot, Terminal, BriefcaseBusiness, PenLine, ArrowUpRight, Copy, Check, Trash2, Download, CircleHelp, Menu, X, Zap, BrainCircuit, AlertCircle, RefreshCw} from 'lucide-react';
import './styles.css';

const MODES=[
 {id:'general',label:'General',icon:Sparkles,description:'Ask anything'},
 {id:'business',label:'Business',icon:BriefcaseBusiness,description:'Strategy & planning'},
 {id:'code',label:'Coding',icon:Terminal,description:'Build & debug'},
 {id:'writing',label:'Writing',icon:PenLine,description:'Draft & refine'}
];
const STARTERS=[
 {mode:'business',icon:BriefcaseBusiness,title:'Plan a new business',text:'Create a launch plan for an AI SaaS product.'},
 {mode:'code',icon:Terminal,title:'Build something',text:'Explain how to build a React dashboard with a backend API.'},
 {mode:'writing',icon:PenLine,title:'Draft professional content',text:'Write a professional introduction email to a prospective client.'},
 {mode:'general',icon:BrainCircuit,title:'Learn something new',text:'Explain how AI agents work in simple terms.'}
];
const KEY='l7-assistant-chats-v1';
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const blank=()=>({id:uid(),title:'New conversation',mode:'general',messages:[],updatedAt:Date.now()});
function restore(){try {let a=JSON.parse(localStorage.getItem(KEY)); if(Array.isArray(a) && a.every(c=>c&&typeof c.id==='string'&&typeof c.title==='string'&&Array.isArray(c.messages)))return a;}catch{}return [];}
function Brand(){return <div className="brand"><div className="logo"><Sparkles size={21}/></div><div><b>L7<span> AI</span></b><small>ASSISTANT</small></div></div>}
function TextMessage({content}){
 const parts=content.split(/(```[\s\S]*?```)/g);
 return <div className="message-text">{parts.map((part,i)=>part.startsWith('```')?<div className="code-wrap" key={i}><small>{part.slice(3).split('\n')[0]||'code'}</small><pre>{part.slice(3,-3).replace(/^[^\n]*\n/,'')}</pre></div>:<div key={i} className="whitespace-pre-wrap break-words">{part}</div>)}</div>;
}
function App(){
 const [chats,setChats]=useState(restore);
 const [active,setActive]=useState(()=>restore()[0]?.id||null);
 const [mode,setMode]=useState('general');
 const [draft,setDraft]=useState('');
 const [query,setQuery]=useState('');
 const [health,setHealth]=useState(null);
 const [pending,setPending]=useState(null);
 const [error,setError]=useState('');
 const [copied,setCopied]=useState('');
 const [sidebar,setSidebar]=useState(false);
 const [help,setHelp]=useState(false);
 const [saved,setSaved]=useState(true);
 const bottom=useRef(null);
 const input=useRef(null);
 const current=chats.find(c=>c.id===active);
 const selectedMode=current?.mode||mode;
 const messages=current?.messages||[];
 const busy=!!pending;
 const currentBusy=pending===active;
 const loadHealth=()=>fetch('/api/health').then(r=>r.json()).then(setHealth).catch(()=>setHealth({provider:'offline',configured:false,model:'Unavailable'}));
 useEffect(()=>{loadHealth()},[]);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(chats));setSaved(true)}catch{setSaved(false)}},[chats]);
 useEffect(()=>{bottom.current?.scrollIntoView({behavior:'smooth'})},[active,messages.length,currentBusy,error]);
 function newChat(){setActive(null);setMode('general');setDraft('');setError('');setSidebar(false);input.current?.focus()}
 function selectChat(c){setActive(c.id);setDraft('');setError('');setSidebar(false)}
 function selectMode(id){if(current){setChats(cs=>cs.map(c=>c.id===current.id?{...c,mode:id}:c))}else setMode(id)}
 function remove(id){if(pending===id)return;if(!window.confirm('Delete this conversation from this browser?'))return;setChats(cs=>cs.filter(c=>c.id!==id));if(active===id)newChat()}
 async function send(text=draft,overrideMode=selectedMode){
   text=text.trim();if(!text||busy)return;
   setError('');setDraft('');
   const c=current||blank(), id=c.id;
   const user={id:uid(),role:'user',content:text};
   const next={...c,mode:overrideMode,title:c.messages.length?c.title:text.slice(0,50),messages:[...c.messages,user],updatedAt:Date.now()};
   setChats(cs=>[next,...cs.filter(x=>x.id!==id)]);setActive(id);setPending(id);setSidebar(false);
   try{
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:overrideMode,messages:next.messages.slice(-40).map(({role,content})=>({role,content}))})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Request failed.');
    const bot={id:uid(),role:'assistant',content:data.reply,provider:data.provider,model:data.model};
    setChats(cs=>cs.map(x=>x.id===id?{...x,messages:[...x.messages,bot],updatedAt:Date.now()}:x));
    setHealth(h=>({...h,provider:data.provider,model:data.model,configured:true}));
   }catch(e){setError(e.message||'Unable to send. Try again.')}
   finally{setPending(null)}
 }
 async function copy(m){try{await navigator.clipboard.writeText(m.content);setCopied(m.id);setTimeout(()=>setCopied(''),1800)}catch{setError('Clipboard unavailable. Select and copy the message manually.')}}
 function exportChat(){if(!current)return;const text=current.title+'\n\n'+messages.map(m=>(m.role==='user'?'You':'L7 AI Assistant')+'\n'+m.content).join('\n\n---\n\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='l7-ai-conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const recent=chats.filter(c=>c.title.toLowerCase().includes(query.toLowerCase()));
 const provider=health?.provider||'loading';
 const providerLabel=provider==='gemini'?'Gemini AI':provider==='ollama'?'Local Ollama':provider==='demo'?'Demo mode':provider==='offline'?'Server offline':'Connecting';
 return <div className="app-shell">
  {sidebar&&<button className="mobile-overlay" onClick={()=>setSidebar(false)} aria-label="Close menu"/>}
  <aside className={'sidebar '+(sidebar?'open':'')}>
   <div className="sidebar-top"><Brand/><button className="mobile-close icon-button" onClick={()=>setSidebar(false)} aria-label="Close sidebar"><X size={20}/></button></div>
   <button onClick={newChat} className="new-chat"><Plus size={19}/> New conversation</button>
   <div className="searchbox"><Search size={16}/><input aria-label="Search conversations" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search conversations"/></div>
   <div className="history-label">RECENT CHATS</div>
   <div className="history">
   {recent.length===0?<p className="empty-history">{query?'No matching conversations.':'Your conversations will appear here.'}</p>:recent.map(c=><div className={'history-item '+(active===c.id?'active':'')} key={c.id}>
      <button onClick={()=>selectChat(c)} className="history-select"><MessageSquare size={16}/><span>{c.title}</span></button>
      <button onClick={()=>remove(c.id)} disabled={pending===c.id} className="delete-chat" aria-label={'Delete '+c.title}><Trash2 size={14}/></button>
   </div>)}
   </div>
   <div className="sidebar-bottom">
     <button className="help-btn" onClick={()=>setHelp(!help)}><CircleHelp size={17}/> Setup & help</button>
     <div className="account"><div className="account-avatar">L7</div><div><b>L-7 SOFTTECH</b><span>AI Workspace</span></div></div>
   </div>
  </aside>
  <main className="main">
   <header className="topbar">
     <div className="topbar-left"><button className="icon-button menu-button" onClick={()=>setSidebar(true)} aria-label="Open menu"><Menu size={22}/></button><div className="header-icon"><Bot size={19}/></div><div><b>L7 Assistant</b><div className="header-caption">Your intelligent workspace</div></div></div>
     <div className="topbar-right"><span className={'provider-pill '+(provider==='demo'?'demo':'')}><span className={'dot '+(health?.configured?'good':'')}/>{providerLabel}</span>{current&&<button className="icon-button export-button" onClick={exportChat} title="Download conversation" aria-label="Download conversation"><Download size={18}/></button>}</div>
   </header>
   <div className="scroll-area">
    {messages.length===0?<div className="welcome">
       <div className="hero-mark"><Sparkles size={37} strokeWidth={1.6}/></div>
       <div className="eyebrow"><Zap size={13}/> L7 AI ASSISTANT</div>
       <h1>What can we <span>build today?</span></h1>
       <p className="welcome-copy">Your AI workspace for ideas, code, business, and everyday productivity.</p>
       <div className="starter-grid">{STARTERS.map(s=><button key={s.mode} className="starter" onClick={()=>send(s.text,s.mode)} disabled={busy}><div className="starter-icon"><s.icon size={23}/></div><ArrowUpRight size={17} className="starter-arrow"/><b>{s.title}</b><p>{s.text}</p></button>)}</div>
       {provider==='demo'&&<p className="welcome-demo"><AlertCircle size={14}/> Demo mode uses scripted examples. Connect a provider for real AI.</p>}
    </div>:<div className="conversation">
      <div className="conversation-title"><h2>{current.title}</h2><span>{MODES.find(m=>m.id===selectedMode)?.label} assistant</span></div>
      {messages.map(m=><div key={m.id} className={'message '+m.role}>
         <div className={'avatar '+m.role}>{m.role==='assistant'?<Sparkles size={19}/>:<span>YOU</span>}</div>
         <div className="message-body"><div className="message-header"><b>{m.role==='assistant'?'L7 AI Assistant':'You'}</b>{m.provider&&<span className="message-label">{m.provider==='demo'?'Scripted demo':m.model||m.provider}</span>}</div><TextMessage content={m.content}/>{m.role==='assistant'&&<button className="copy-btn" onClick={()=>copy(m)}>{copied===m.id?<Check size={14}/>:<Copy size={14}/>} {copied===m.id?'Copied':'Copy'}</button>}</div>
      </div>)}
      {currentBusy&&<div className="message assistant"><div className="avatar assistant"><Sparkles size={19}/></div><div className="message-body"><div className="message-header"><b>L7 AI Assistant</b></div><div className="typing"><i/><i/><i/></div></div></div>}
      <div ref={bottom}/>
    </div>}
   </div>
   <div className="composer-area">
     {error&&<div className="error-bar"><AlertCircle size={17}/><span>{error}</span><button onClick={()=>setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
     <div className="composer">
      <div className="modes">{MODES.map(m=><button key={m.id} disabled={busy} onClick={()=>selectMode(m.id)} title={m.description} className={'mode '+(selectedMode===m.id?'selected':'')}><m.icon size={15}/>{m.label}</button>)}</div>
      <div className="input-row"><textarea ref={input} value={draft} onChange={e=>setDraft(e.target.value)} rows={2} maxLength={12000} placeholder="Ask L7 AI anything..." aria-label="Write your message" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/><button className="send-btn" disabled={busy||!draft.trim()} onClick={()=>send()} aria-label="Send message"><Send size={20}/></button></div>
     </div>
     <div className="composer-footer"><span>AI can make mistakes. Verify important information.</span><span>{saved?'Saved on this browser':'Local storage unavailable'}</span></div>
   </div>
  </main>
  {help&&<div className="modal-backdrop" onClick={()=>setHelp(false)}><section className="help-modal" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Setup and help"><div className="modal-heading"><h2>Connect your AI</h2><button className="icon-button" onClick={()=>setHelp(false)} aria-label="Close"><X size={20}/></button></div><p>Provider: <strong>{providerLabel}</strong></p><p className="muted">Configuration stays on your local server. Never put API keys into a public repository.</p><ol><li>Copy <code>.env.example</code> to <code>.env</code>.</li><li>For Gemini, set <code>AI_PROVIDER=gemini</code> and add your API key.</li><li>For Ollama, set <code>AI_PROVIDER=ollama</code> and your installed <code>OLLAMA_MODEL</code>.</li><li>Restart the app with <code>npm run dev</code>.</li></ol><p className="muted">Gemini sends chat content to Google; Ollama uses the configured local model. Demo mode is offline and scripted. Chat history stays in local browser storage.</p><button className="refresh" onClick={loadHealth}><RefreshCw size={16}/> Refresh status</button></section></div>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);

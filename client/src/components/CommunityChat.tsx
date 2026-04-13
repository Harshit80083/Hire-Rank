import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  MessageSquare,
  Send,
  Search,
  MapPin,
  User,
  MoreVertical,
  Hash,
  ShieldAlert
} from 'lucide-react';
import { API_BASE_URL } from '../constants';

interface Peer {
  userId: string;
  fullName: string;
  location: string;
  skills: string[];
  commonSkills: string[];
  photoUrl: string | null;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    email: string;
  };
}

interface Conversation {
  id: string;
  participants: any[];
  messages: Message[];
}

export default function CommunityChat() {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const currentUserId = localStorage.getItem('userId');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // 1. Fetch Peers and Conversations
    const fetchData = async () => {
      try {
        const [peersRes, convsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/community/peers`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${API_BASE_URL}/api/community/conversations`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);
        setPeers(peersRes.data);
        setConversations(convsRes.data);
        setLoading(false);
      } catch (err) {
        console.error('Failed to fetch community data', err);
        setLoading(false);
      }
    };

    fetchData();

    // 2. Initialize Socket
    const newSocket = io(API_BASE_URL, {
      auth: { token }
    });

    setSocket(newSocket);

    newSocket.on('new_message', (message: Message) => {
      if (message.conversationId === activeConvId) {
        setMessages(prev => [...prev, message]);
      }
      // Update conversations list for snippet
      setConversations(prev => {
        const updated = prev.map(c => {
          if (c.id === message.conversationId) {
            return { ...c, messages: [message] };
          }
          return c;
        });
        return updated;
      });
    });

    return () => {
      newSocket.disconnect();
    };
  }, [activeConvId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const selectConversation = async (convId: string) => {
    setActiveConvId(convId);
    if (socket) {
      socket.emit('join_conversation', convId);
    }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE_URL}/api/community/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  };

  const startConversation = async (recipientId: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_BASE_URL}/api/community/conversations/start`, { recipientId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const conv = res.data;
      if (!conversations.find(c => c.id === conv.id)) {
        setConversations(prev => [conv, ...prev]);
      }
      selectConversation(conv.id);
    } catch (err) {
      console.error('Failed to start conversation', err);
    }
  };

  const blockUser = async () => {
    if (!otherParticipant || !activeConvId) return;
    if (!window.confirm(`Are you sure you want to block ${otherParticipant.fullName || 'this user'}? You will no longer see their messages or be able to chat with them.`)) return;

    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE_URL}/api/community/block`, {
        blockedId: activeConv?.participants.find(p => p.userId !== currentUserId)?.userId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Remove from conversations and reset active
      setConversations(prev => prev.filter(c => c.id !== activeConvId));
      setActiveConvId(null);
      setMessages([]);

      // Refresh peers to exclude blocked
      const peersRes = await axios.get(`${API_BASE_URL}/api/community/peers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPeers(peersRes.data);

      alert("User blocked.");
    } catch (err) {
      console.error('Failed to block user', err);
      alert("Failed to block user.");
    }
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConvId || !socket) return;

    socket.emit('send_message', {
      conversationId: activeConvId,
      content: newMessage
    });

    setNewMessage('');
  };

  const filteredPeers = peers.filter(p =>
    p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) return <div className="pt-32 text-center text-stone-500">Loading Community...</div>;

  const activeConv = conversations.find(c => c.id === activeConvId);
  const otherParticipant = activeConv?.participants.find(p => p.userId !== currentUserId)?.user?.jobSeekerProfile;

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 md:px-8 pt-24 h-[calc(100vh-2rem)] flex gap-6 pb-8">
      {/* Sidebar: Peers & Conversations */}
      <div className="w-80 flex flex-col gap-6">
        <div className="bg-white/70 backdrop-blur-xl rounded-[2rem] border border-stone-200/50 shadow-xl overflow-hidden flex flex-col flex-1">
          <div className="p-6 pb-4 border-b border-stone-100">
            <h2 className="text-xl font-black text-stone-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-orange-500" /> Community
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                placeholder="Find peers or skills..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-stone-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            {/* Suggested Peers */}
            <div className="px-4 py-2">
              <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Suggested Peers</span>
            </div>
            {filteredPeers.map(peer => (
              <button
                key={peer.userId}
                onClick={() => startConversation(peer.userId)}
                className="w-full p-3 hover:bg-stone-50 rounded-2xl transition-all group text-left flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm flex-shrink-0">
                  {peer.photoUrl ? (
                    <img src={peer.photoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 text-orange-400" />
                  )}
                </div>
                <div className="flex-1 truncate">
                  <p className="text-sm font-bold text-stone-900 truncate">{peer.fullName || 'Anonymous'}</p>
                  <p className="text-[10px] font-medium text-stone-500 flex items-center gap-1">
                    <MapPin className="w-2.5 h-2.5" /> {peer.location || 'Remote'}
                  </p>
                </div>
                {peer.commonSkills.length > 0 && (
                  <div className="px-1.5 py-0.5 bg-orange-50 rounded-md">
                    <span className="text-[8px] font-black text-orange-600">+{peer.commonSkills.length}</span>
                  </div>
                )}
              </button>
            ))}

            {/* Active Chats */}
            {conversations.length > 0 && (
              <>
                <div className="px-4 py-4">
                  <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Recent Chats</span>
                </div>
                {conversations.map(conv => {
                  const partner = conv.participants.find(p => p.userId !== currentUserId)?.user?.jobSeekerProfile;
                  const lastMsg = conv.messages[0];
                  return (
                    <button
                      key={conv.id}
                      onClick={() => selectConversation(conv.id)}
                      className={`w-full p-4 rounded-[1.5rem] transition-all text-left flex items-center gap-3 ${activeConvId === conv.id ? 'bg-orange-500 shadow-lg shadow-orange-500/20' : 'hover:bg-stone-50'}`}
                    >
                      <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-white shadow-sm flex-shrink-0 bg-stone-200">
                        {partner?.photoUrl ? (
                          <img src={partner.photoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-stone-100">
                            <MessageSquare className={`w-6 h-6 ${activeConvId === conv.id ? 'text-white' : 'text-stone-300'}`} />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 truncate">
                        <p className={`text-sm font-black truncate ${activeConvId === conv.id ? 'text-white' : 'text-stone-900'}`}>{partner?.fullName || 'Peer Candidate'}</p>
                        <p className={`text-[11px] font-medium truncate ${activeConvId === conv.id ? 'text-white/80' : 'text-stone-500'}`}>
                          {lastMsg ? lastMsg.content : 'Start chatting...'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Chat Window */}
      <div className="flex-1 flex flex-col bg-white/70 backdrop-blur-xl rounded-[2.5rem] border border-stone-200/50 shadow-2xl overflow-hidden relative">
        {!activeConvId ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mb-6">
              <MessageSquare className="w-10 h-10 text-stone-300" />
            </div>
            <h3 className="text-2xl font-black text-stone-900 mb-2">Connect with your Community</h3>
            <p className="text-stone-500 max-w-sm mb-8">Choose a peer from the left to start a real-time conversation about jobs, skills, or projects.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <div className="px-4 py-2 bg-white border border-stone-100 rounded-full text-xs font-bold text-stone-600 shadow-sm flex items-center gap-2">
                <Hash className="w-3.5 h-3.5 text-orange-400" /> Interview Tips
              </div>
              <div className="px-4 py-2 bg-white border border-stone-100 rounded-full text-xs font-bold text-stone-600 shadow-sm flex items-center gap-2">
                <Hash className="w-3.5 h-3.5 text-orange-400" /> Salary Insights
              </div>
              <div className="px-4 py-2 bg-white border border-stone-100 rounded-full text-xs font-bold text-stone-600 shadow-sm flex items-center gap-2">
                <Hash className="w-3.5 h-3.5 text-orange-400" /> Tech Stack Help
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="h-20 px-8 flex items-center justify-between border-b border-stone-100">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-stone-100 border-2 border-white shadow-sm">
                  {otherParticipant?.photoUrl ? (
                    <img src={otherParticipant.photoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><User className="w-5 h-5 text-stone-400" /></div>
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-stone-900 leading-tight">{otherParticipant?.fullName || 'Peer Candidate'}</h4>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Active Now</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={blockUser}
                  title="Block User"
                  className="p-2 hover:bg-red-50 text-stone-400 hover:text-red-500 rounded-full transition-all group flex items-center gap-2"
                >
                  <span className="hidden group-hover:inline text-[10px] font-black uppercase tracking-widest">Block</span>
                  <ShieldAlert className="w-5 h-5" />
                </button>
                <button className="p-2 hover:bg-stone-100 rounded-full transition-colors"><MoreVertical className="w-5 h-5 text-stone-400" /></button>
              </div>
            </div>

            {/* Messages Area */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar scroll-smooth"
            >
              <AnimatePresence>
                {messages.map((msg) => {
                  const isMe = msg.senderId === currentUserId;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[70%] group`}>
                        <div className={`
                            px-6 py-3.5 rounded-[1.75rem] text-sm font-medium shadow-sm relative
                             ${isMe
                            ? 'bg-stone-900 text-white rounded-tr-none'
                            : 'bg-white border border-stone-100 text-stone-900 rounded-tl-none'}
                         `}>
                          {msg.content}
                          {isMe && (
                            <div className="absolute right-0 bottom-[-1.5rem] opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[9px] font-black text-stone-400 uppercase">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          )}
                          {!isMe && (
                            <div className="absolute left-0 bottom-[-1.5rem] opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[9px] font-black text-stone-400 uppercase">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Input Area */}
            <div className="p-6 pt-2">
              <form
                onSubmit={sendMessage}
                className="bg-white border border-stone-200 rounded-[2rem] p-2 flex items-center gap-2 shadow-xl shadow-stone-900/5 focus-within:ring-4 focus-within:ring-orange-500/10 transition-all"
              >
                <input
                  type="text"
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder="Type a message to your community..."
                  className="flex-1 bg-transparent border-none outline-none pl-4 text-sm font-medium text-stone-900"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white p-3 rounded-2xl transition-all active:scale-95 shadow-lg shadow-orange-500/20"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

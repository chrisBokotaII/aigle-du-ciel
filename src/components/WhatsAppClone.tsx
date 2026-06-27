import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Phone,
  MoreVertical,
  Search,
  Paperclip,
  Smile,
  Send,
  Mic,
  Camera,
  Video,
  Settings,
  User as UserIcon,
  Check,
  CheckCheck,
  ChevronLeft,
  Users,
  Circle,
  Image as ImageIcon,
} from "lucide-react";
import { db, auth } from "../lib/firebase";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  where,
  doc,
  getDoc,
} from "firebase/firestore";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";

// Types
export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  timestamp: any;
  status: "sent" | "delivered" | "read";
  type: "text" | "image" | "audio";
}

export interface Chat {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
  avatar: string;
  isOnline: boolean;
  type: "private" | "group";
}

// Dummy Data for UI showcase (fallback if Firebase is empty)
const DUMMY_CHATS: Chat[] = [
  {
    id: "1",
    name: "Prof. Jean-Pierre",
    lastMessage: "Les notes sont disponibles.",
    time: "10:42 AM",
    unreadCount: 3,
    avatar: "https://i.pravatar.cc/150?u=teacher",
    isOnline: true,
    type: "private",
  },
  {
    id: "2",
    name: "Maman de Sophie",
    lastMessage: "Sera-t-elle absente demain?",
    time: "09:15 AM",
    unreadCount: 0,
    avatar: "https://i.pravatar.cc/150?u=parent",
    isOnline: true,
    type: "private",
  },
  {
    id: "3",
    name: "Directeur Général",
    lastMessage: "Réunion à 14h.",
    time: "Yesterday",
    unreadCount: 1,
    avatar: "https://i.pravatar.cc/150?u=director",
    isOnline: false,
    type: "private",
  },
  {
    id: "4",
    name: "Classe 5ème B (Parents)",
    lastMessage: "N'oubliez pas la sortie.",
    time: "Monday",
    unreadCount: 0,
    avatar: "https://i.pravatar.cc/150?u=group1",
    isOnline: true,
    type: "group",
  },
];

export default function WhatsAppClone({
  messages: appMessages = [],
  groups = [],
  users = [],
  activeGroupId = null,
  setActiveGroupId = (id: string | null) => {},
  currentUser: appCurrentUser = null,
}: any) {
  const [activeTab, setActiveTab] = useState<
    "chats" | "status" | "calls" | "settings"
  >("chats");
  const [chats, setChats] = useState<Chat[]>(DUMMY_CHATS);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [localMessages, setLocalMessages] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [newMessage, setNewMessage] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [useLocalOnly, setUseLocalOnly] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatTarget, setNewChatTarget] = useState("");
  const [searchContactQuery, setSearchContactQuery] = useState("");

  const CONTACTS = [
    { name: "Prof. Alain", phone: "+243 81 234 5678" },
    { name: "Maman de Lucas", phone: "+243 82 345 6789" },
    { name: "Directeur Adjoint", phone: "+243 99 456 7890" },
    { name: "Prof. Sarah", phone: "+243 81 567 8901" },
    { name: "Papa de Marie", phone: "+243 82 678 9012" },
  ];

  const [openedChats, setOpenedChats] = useState<Set<string>>(new Set());

  // Derive chats from groups and users
  useEffect(() => {
    const combinedChats: Chat[] = [];

    // Add groups
    if (groups && groups.length > 0) {
      groups.forEach((g: any) => {
        const groupMsgs = appMessages.filter((m: any) => m.groupId === g.id);
        const lastMsg =
          groupMsgs.length > 0 ? groupMsgs[groupMsgs.length - 1] : null;
        const isOpened = openedChats.has(g.id) || activeGroupId === g.id;

        combinedChats.push({
          id: g.id,
          name: g.name,
          lastMessage: lastMsg ? lastMsg.content : "Nouveau groupe",
          time: lastMsg
            ? lastMsg.timestamp.substring(11, 16)
            : g.createdAt?.substring(11, 16) || "12:00",
          unreadCount: isOpened ? 0 : groupMsgs.length > 0 ? 1 : 0,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(g.name)}&background=random`,
          isOnline: true,
          type: "group",
        });
      });
    }

    // Direct users
    const directUserIds = new Set<string>();
    appMessages.forEach((m: any) => {
      if (!m.groupId && m.receiverId && m.senderId) {
        if (m.senderId !== appCurrentUser?.id) directUserIds.add(m.senderId);
        if (m.receiverId !== appCurrentUser?.id)
          directUserIds.add(m.receiverId);
      }
    });

    Array.from(directUserIds).forEach((userId: string) => {
      if (combinedChats.find((c) => c.id === userId)) return;

      const userMsgs = appMessages.filter(
        (m: any) =>
          !m.groupId && (m.senderId === userId || m.receiverId === userId),
      );
      const lastMsg =
        userMsgs.length > 0 ? userMsgs[userMsgs.length - 1] : null;
      const isOpened = openedChats.has(userId) || activeGroupId === userId;
      const uInfo = users.find((u: any) => u.id === userId);
      const name = uInfo
        ? uInfo.fullName
        : userId.includes("teacher")
          ? "Professeur"
          : "Utilisateur";

      combinedChats.push({
        id: userId,
        name: name,
        lastMessage: lastMsg ? lastMsg.content : "...",
        time: lastMsg ? lastMsg.timestamp.substring(11, 16) : "12:00",
        unreadCount: isOpened
          ? 0
          : userMsgs.filter(
              (m: any) => m.receiverId === appCurrentUser?.id && !m.read,
            ).length || (userMsgs.length > 0 ? 1 : 0),
        avatar: `https://i.pravatar.cc/150?u=${userId}`,
        isOnline: true,
        type: "private",
      });
    });

    if (combinedChats.length === 0) {
      setChats(DUMMY_CHATS);
    } else {
      setChats(combinedChats.sort((a, b) => b.time.localeCompare(a.time)));
    }
  }, [groups, users, appMessages, openedChats, activeGroupId, appCurrentUser]);

  // Handle activeGroupId
  useEffect(() => {
    if (activeGroupId) {
      const c = chats.find((ch) => ch.id === activeGroupId);
      if (c) {
        setSelectedChat(c);
      } else {
        const dummy = DUMMY_CHATS.find((ch) => ch.id === activeGroupId);
        if (dummy) setSelectedChat(dummy);
      }
      setOpenedChats((prev) => new Set(prev).add(activeGroupId));
    }
  }, [activeGroupId, chats]);

  // Populate messages for selected chat
  useEffect(() => {
    if (!selectedChat) return;

    const chatMsgs = appMessages
      .filter((m: any) => {
        if (selectedChat.type === "group") {
          return m.groupId === selectedChat.id;
        } else {
          return (
            !m.groupId &&
            (m.senderId === selectedChat.id || m.receiverId === selectedChat.id)
          );
        }
      })
      .map((m: any) => {
        return {
          id: m.id,
          chatId: selectedChat.id,
          text: m.content,
          senderId: m.senderId,
          timestamp: { toDate: () => new Date(m.timestamp || Date.now()) },
          status: "read",
          type: "text",
        } as ChatMessage;
      });

    const localMsgs = localMessages[selectedChat.id] || [];

    const all = [...chatMsgs, ...localMsgs].sort(
      (a, b) => a.timestamp.toDate().getTime() - b.timestamp.toDate().getTime(),
    );

    if (all.length === 0 && DUMMY_CHATS.find((c) => c.id === selectedChat.id)) {
      all.push({
        id: `dummy-${selectedChat.id}`,
        chatId: selectedChat.id,
        text: selectedChat.lastMessage || "Bonjour!",
        senderId: "other-user",
        timestamp: { toDate: () => new Date(Date.now() - 3600000) },
        status: "read",
        type: "text",
      });
    }

    setMessages(all);
  }, [selectedChat, appMessages, localMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    const msgText = newMessage;
    setNewMessage("");

    const localMsg: ChatMessage = {
      id: Date.now().toString(),
      chatId: selectedChat.id,
      text: msgText,
      senderId: appCurrentUser?.id || "local-user",
      timestamp: { toDate: () => new Date() },
      status: "sent",
      type: "text",
    };

    setLocalMessages((prev) => ({
      ...prev,
      [selectedChat.id]: [...(prev[selectedChat.id] || []), localMsg],
    }));

    // update dummy chats time if no active backend
    setChats((prev) =>
      prev.map((c) =>
        c.id === selectedChat.id
          ? {
              ...c,
              lastMessage: msgText,
              time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            }
          : c,
      ),
    );
  };

  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const renderSidebar = () => {
    return (
      <div
        className={`w-full md:w-[380px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full ${selectedChat ? "hidden md:flex" : "flex"}`}
      >
        {/* Header */}
        <div className="h-16 px-4 bg-slate-100 dark:bg-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden">
              <img
                src="https://i.pravatar.cc/150?u=me"
                alt="My Avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="font-semibold text-slate-800 dark:text-slate-100">
              WhatsApp
            </h2>
          </div>
          <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
            <button className="hover:text-slate-700 dark:hover:text-slate-200">
              <Circle
                className="w-5 h-5"
                onClick={() => setActiveTab("status")}
              />
            </button>
            <button className="hover:text-slate-700 dark:hover:text-slate-200">
              <MessageSquare
                className="w-5 h-5"
                onClick={() => setActiveTab("chats")}
              />
            </button>
            <button className="hover:text-slate-700 dark:hover:text-slate-200">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex-shrink-0">
          {["chats", "status", "calls"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`flex-1 py-3 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? "text-green-600 dark:text-green-500 border-b-2 border-green-600 dark:border-green-500"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content based on tab */}
        {activeTab === "chats" && (
          <>
            {/* Search */}
            <div className="p-3 bg-white dark:bg-slate-900 flex-shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search or start new chat"
                  className="w-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/50"
                />
              </div>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto relative min-h-0">
              {chats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => {
                    setSelectedChat(chat);
                    if (setActiveGroupId) setActiveGroupId(chat.id);
                    setOpenedChats((prev) => new Set(prev).add(chat.id));
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${selectedChat?.id === chat.id ? "bg-slate-100 dark:bg-slate-800" : ""}`}
                >
                  <div className="relative">
                    <img
                      src={chat.avatar}
                      alt={chat.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    {chat.isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
                    )}
                  </div>
                  <div className="flex-1 text-left border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                        {chat.name}
                      </h3>
                      <span
                        className={`text-xs ${chat.unreadCount > 0 ? "text-green-600 dark:text-green-500 font-medium" : "text-slate-500 dark:text-slate-400"}`}
                      >
                        {chat.time}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                        {chat.lastMessage}
                      </p>
                      {chat.unreadCount > 0 && (
                        <span className="bg-green-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}

              <button
                onClick={() => setShowNewChatModal(true)}
                className="absolute bottom-6 right-6 w-14 h-14 bg-green-500 hover:bg-green-600 rounded-full shadow-lg flex items-center justify-center text-white transition-transform hover:scale-105 active:scale-95"
              >
                <MessageSquare className="w-6 h-6" />
              </button>
            </div>

            {showNewChatModal && (
              <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 z-20 flex flex-col p-4">
                <div className="flex items-center gap-4 mb-6">
                  <button
                    onClick={() => setShowNewChatModal(false)}
                    className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <h2 className="font-semibold text-lg text-slate-900 dark:text-slate-100">
                    Nouvelle discussion
                  </h2>
                </div>
                <div className="bg-slate-100 dark:bg-slate-800 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-3 text-green-600 dark:text-green-500 font-medium cursor-pointer mb-4">
                    <div className="w-10 h-10 rounded-full bg-green-500 text-white flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    Nouveau groupe
                  </div>
                  <div className="flex items-center gap-3 text-green-600 dark:text-green-500 font-medium cursor-pointer">
                    <div className="w-10 h-10 rounded-full bg-green-500 text-white flex items-center justify-center">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    Nouveau contact
                  </div>
                </div>

                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchContactQuery}
                    onChange={(e) => setSearchContactQuery(e.target.value)}
                    placeholder="Rechercher par nom ou numéro..."
                    className="w-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>

                <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2 px-2">
                  Contacts sur EduSmart
                </h3>
                <div className="flex-1 overflow-y-auto">
                  {CONTACTS.filter(
                    (c) =>
                      c.name
                        .toLowerCase()
                        .includes(searchContactQuery.toLowerCase()) ||
                      c.phone.includes(searchContactQuery),
                  ).map((contact, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const newChat = {
                          id: `new-${Date.now()}`,
                          name: contact.name,
                          lastMessage: "",
                          time: "Now",
                          unreadCount: 0,
                          avatar: `https://i.pravatar.cc/150?u=new${i}`,
                          isOnline: true,
                          type: "private",
                        } as Chat;
                        setChats((prev) => [newChat, ...prev]);
                        setSelectedChat(newChat);
                        setShowNewChatModal(false);
                        setSearchContactQuery("");
                      }}
                      className="w-full flex items-center gap-3 px-2 py-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-left"
                    >
                      <img
                        src={`https://i.pravatar.cc/150?u=new${i}`}
                        alt={contact.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {contact.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {contact.phone}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "status" && (
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50 dark:bg-slate-900">
            <div className="flex items-center gap-4 mb-6 cursor-pointer">
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden border-2 border-slate-200 dark:border-slate-800">
                  <img
                    src="https://i.pravatar.cc/150?u=me"
                    alt="My Status"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 text-white rounded-full flex items-center justify-center text-xl font-bold border-2 border-white dark:border-slate-900">
                  +
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  My Status
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Tap to add status update
                </p>
              </div>
            </div>
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4 px-1">
              Recent updates
            </h4>
            {/* Dummy statuses */}
            <div className="flex items-center gap-4 mb-4 cursor-pointer">
              <div className="w-12 h-12 rounded-full p-[2px] bg-green-500">
                <img
                  src={DUMMY_CHATS[0].avatar}
                  alt=""
                  className="w-full h-full object-cover rounded-full border-2 border-white dark:border-slate-900"
                />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {DUMMY_CHATS[0].name}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Today, 10:30 AM
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "calls" && (
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50 dark:bg-slate-900">
            <div className="flex items-center gap-4 mb-6 cursor-pointer">
              <div className="w-12 h-12 rounded-full bg-green-500 text-white flex items-center justify-center shadow-sm">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  Create call link
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Share a link for your WhatsApp call
                </p>
              </div>
            </div>
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4 px-1">
              Recent
            </h4>
            <div className="flex justify-between items-center mb-4 cursor-pointer">
              <div className="flex items-center gap-4">
                <img
                  src={DUMMY_CHATS[1].avatar}
                  alt=""
                  className="w-12 h-12 object-cover rounded-full"
                />
                <div>
                  <h3 className="font-semibold text-red-500">
                    {DUMMY_CHATS[1].name}
                  </h3>
                  <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
                    <ChevronLeft className="w-4 h-4 text-red-500 rotate-[-135deg]" />
                    Yesterday, 18:45
                  </div>
                </div>
              </div>
              <Phone className="w-5 h-5 text-green-500" />
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderChatArea = () => {
    if (!selectedChat) {
      return (
        <div className="hidden md:flex flex-1 flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 border-b-8 border-green-500">
          <div className="w-64 h-64 mb-8 opacity-50">
            <svg
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M50 90C72.0914 90 90 72.0914 90 50C90 27.9086 72.0914 10 50 10C27.9086 10 10 27.9086 10 50C10 57.5144 12.0734 64.5453 15.6565 70.5186L12 88L29.4814 84.3435C35.4547 87.9266 42.4856 90 50 90Z"
                fill="currentColor"
                className="text-slate-200 dark:text-slate-800"
              />
            </svg>
          </div>
          <h2 className="text-3xl font-light text-slate-700 dark:text-slate-300 mb-4">
            WhatsApp for Web
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-center max-w-md">
            Send and receive messages without keeping your phone online.
            <br />
            Use WhatsApp on up to 4 linked devices and 1 phone at the same time.
          </p>
        </div>
      );
    }

    return (
      <div
        className={`flex-1 flex flex-col bg-[#efeae2] dark:bg-[#0b141a] relative ${!selectedChat ? "hidden md:flex" : "flex"}`}
      >
        {/* Chat Background Pattern */}
        <div
          className="absolute inset-0 opacity-[0.06] dark:opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              'url("https://static.whatsapp.net/rsrc.php/v3/yl/r/r2qX8d0P1-M.png")',
          }}
        ></div>

        {/* Chat Header */}
        <div className="h-16 px-4 bg-slate-100 dark:bg-slate-800 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden text-slate-500"
              onClick={() => setSelectedChat(null)}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <img
              src={selectedChat.avatar}
              alt={selectedChat.name}
              className="w-10 h-10 rounded-full object-cover"
            />
            <div>
              <h3 className="font-medium text-slate-900 dark:text-slate-100">
                {selectedChat.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedChat.isOnline ? "online" : "last seen recently"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-slate-500 dark:text-slate-400">
            <Video className="w-5 h-5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200" />
            <Phone className="w-5 h-5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200" />
            <Search className="w-5 h-5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200" />
            <MoreVertical className="w-5 h-5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200" />
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 z-10 space-y-4 min-h-0">
          <div className="flex justify-center mb-6">
            <span className="bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs py-1 px-3 rounded-lg shadow-sm backdrop-blur-sm">
              Today
            </span>
          </div>
          <div className="flex justify-center mb-6">
            <span className="bg-yellow-100/90 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200 text-xs py-2 px-4 rounded-lg shadow-sm text-center max-w-md">
              <span className="mr-1">🔒</span> Messages and calls are end-to-end
              encrypted. No one outside of this chat, not even WhatsApp, can
              read or listen to them.
            </span>
          </div>

          {/* Real messages from Firebase / App state */}
          {messages.map((msg) => {
            const isMe =
              msg.senderId === appCurrentUser?.id ||
              msg.senderId === "local-user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col space-y-2 ${isMe ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[80%] p-2 rounded-lg shadow-sm relative ${
                    isMe
                      ? "bg-[#d9fdd3] dark:bg-[#005c4b] rounded-tr-none"
                      : "bg-white dark:bg-slate-800 rounded-tl-none"
                  }`}
                >
                  <p className="text-sm text-slate-900 dark:text-slate-100">
                    {msg.text}
                  </p>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span
                      className={`text-[10px] ${isMe ? "text-slate-500 dark:text-green-100/70" : "text-slate-500"}`}
                    >
                      {msg.timestamp
                        ? new Date(msg.timestamp.toDate()).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" },
                          )
                        : "..."}
                    </span>
                    {isMe && <CheckCheck className="w-3 h-3 text-blue-500" />}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-slate-100 dark:bg-slate-800 px-4 py-3 flex items-center gap-3 z-10">
          <Smile className="w-6 h-6 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer" />
          <Paperclip className="w-6 h-6 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer" />
          <form onSubmit={handleSendMessage} className="flex-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message"
              className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
            />
          </form>
          {newMessage.trim() ? (
            <button
              onClick={handleSendMessage}
              className="bg-green-500 hover:bg-green-600 text-white p-2 rounded-full transition-colors"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          ) : (
            <Mic className="w-6 h-6 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer" />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full flex bg-white dark:bg-slate-900 md:rounded-2xl overflow-hidden md:border border-slate-200 dark:border-slate-800 md:shadow-xl">
      {renderSidebar()}
      {renderChatArea()}
    </div>
  );
}

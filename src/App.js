import { useEffect, useState, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import io from "socket.io-client";
import EmojiPicker from "emoji-picker-react";
import "./App.css";

const socket = io.connect("https://vibechat-backend-i8sg.onrender.com");

function App() {
  // LOGIN
  const [currentUser, setCurrentUser] = useState(null);
  const [tempUsername, setTempUsername] = useState("");
  const [photo, setPhoto] = useState(null);
  const [room, setRoom] = useState("");

  // CHAT
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [users, setUsers] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [systemMessages, setSystemMessages] = useState([]);
  const [showEmoji, setShowEmoji] = useState(false);

  // AUTO SCROLL
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chat]);

  // PHOTO LOGIN
  const joinChat = async () => {
    if (!tempUsername || !photo) return alert("Enter name & select photo");

    const formData = new FormData();
    formData.append("photo", photo);

    try {
      const res = await fetch("https://vibechat-backend-i8sg.onrender.com/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      setCurrentUser({
        name: tempUsername,
        photo: data.image,
      });
    } catch (err) {
      alert("Backend not running or upload failed");
      console.error(err);
    }
  };

  // SOCKET
  useEffect(() => {
    if (!currentUser || !room) return;

    socket.emit("join_room", { username: currentUser.name, room });

    socket.on("receive_message", (data) => {
      setChat((prev) => [...prev, data]);
    });

    socket.on("users_list", setUsers);
    socket.on("user_typing", setTypingUser);
    socket.on("user_stop_typing", () => setTypingUser(""));
    socket.on("user_joined", (u) =>
      setSystemMessages((p) => [...p, `${u} joined the chat`])
    );
    socket.on("user_left", (u) =>
      setSystemMessages((p) => [...p, `${u} left the chat`])
    );

    return () => socket.removeAllListeners();
  }, [currentUser, room]);

  // SEND MESSAGE
  const sendMessage = () => {
    if (!message.trim()) return;

    const data = {
      id: Date.now(),
      username: currentUser.name,
      photo: currentUser.photo,
      message,
      self: true,
    };

    socket.emit("send_message", data);
    setChat((prev) => [...prev, data]);
    setMessage("");
    socket.emit("stop_typing");
  };

  // ================= LOGIN =================
  if (!currentUser) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1 className="logo-text">VibeChat</h1>
          <p className="tagline">Chat the vibe. Live the moment.</p>

          <input
            placeholder="Enter your username"
            value={tempUsername}
            onChange={(e) => setTempUsername(e.target.value)}
          />
            <div className="photo-upload">
  <label htmlFor="photoInput" className="photo-circle">
    {photo ? (
      <img
        src={URL.createObjectURL(photo)}
        alt="Profile"
        className="profile-preview"
      />
    ) : (
      <div className="camera-icon">📷</div>
    )}
  </label>

  <input
    id="photoInput"
    type="file"
    accept="image/*"
    hidden
    onChange={(e) => setPhoto(e.target.files[0])}
  />

  <p className="photo-text">Upload Profile Photo</p>
</div>
          

          <button onClick={joinChat}>Join Chat</button>
        </div>
      </div>
    );
  }

  // ================= ROOM =================
  if (!room) {
    return (
      <div className="room-page">
        <h2>Welcome {currentUser.name} 👋</h2>
        <h3>Select a Room</h3>

        <div className="room-select">
          {["General", "Tech", "Gaming", "College"].map((r) => (
            <button key={r} onClick={() => setRoom(r)}>
              {r}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ================= CHAT =================
  return (
    <div className="chat-container">
      {/* SIDEBAR */}
      <div className="sidebar">
        <h3>Online Users</h3>
        {users.map((u, i) => (
          <p key={i}>🟢 {u}</p>
        ))}

        <button className="logout-btn" onClick={() => window.location.reload()}>
          🚪 Logout
        </button>
      </div>

      {/* CHAT */}
      <div className="chat-area">
        <h2>VibeChat </h2>

        <div className="messages">
          {systemMessages.map((msg, i) => (
            <p key={i} className="system">{msg}</p>
          ))}

          <AnimatePresence>
            {chat.map((msg, i) => (
              <div
                key={i}
                className={`chat-bubble ${msg.self ? "my-msg" : "other-msg"}`}
              >
                <div className="msg-header">
                  <img
                    src={msg.photo}
                    alt={`${msg.username} avatar`}
                    className="avatar"
                  />
                  <strong>{msg.username}</strong>
                </div>

                <div className="msg-text">{msg.message}</div>
              </div>
            ))}
          </AnimatePresence>

          <div ref={messagesEndRef} />

          {typingUser && typingUser !== currentUser.name && (
            <div className="typing-indicator">✍ {typingUser} is typing...</div>
          )}
        </div>

        {showEmoji && (
          <div className="emoji-box">
            <EmojiPicker onEmojiClick={(e) => setMessage((p) => p + e.emoji)} />
          </div>
        )}

        <div className="chat-input">
          <button onClick={() => setShowEmoji(!showEmoji)}>😄</button>

          <input
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              socket.emit("typing", currentUser.name);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            placeholder="Type a message..."
          />

          <button onClick={sendMessage}>➤</button>
        </div>
      </div>
    </div>
  );
}

export default App;

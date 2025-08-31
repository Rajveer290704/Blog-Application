import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useDispatch, useSelector } from 'react-redux';
import { addMessage, setConnectionStatus, clearChat } from '@/redux/chatSlice';

const Chat = () => {
  const [message, setMessage] = useState('');
  const dispatch = useDispatch();
  const { messages, isConnected, hasShownWelcome } = useSelector(state => state.chat);
  const { user } = useSelector(state => state.auth);
  const currentUserId = user?._id;
  const socketRef = useRef();
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    // Connect to WebSocket server
    socketRef.current = io('http://localhost:7000');

    // Connection established
    socketRef.current.on('connect', () => {
      console.log('Connected to WebSocket server');
      dispatch(setConnectionStatus(true));

      // Mark welcome as shown in the state to prevent any future welcome messages
      if (!hasShownWelcome) {
        dispatch({ type: 'chat/setHasShownWelcome', payload: true });
      }
    });

    // Handle disconnection
    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
      dispatch(setConnectionStatus(false));
    });

    // Listen for messages
    socketRef.current.on('message', (data) => {
      console.log('Message received:', data);
      // Only add the message if it's not from the current user
      // (current user's messages are already added via the sendMessage function)
      if (data.userId !== currentUserId) {
        dispatch(addMessage({
          ...data,
          isCurrentUser: false
        }));
      }
    });

    // Clean up on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const sendMessage = (e) => {
    e.preventDefault();
    if (message.trim() && socketRef.current && isConnected) {
      const messageData = {
        text: message,
        timestamp: new Date().toLocaleTimeString(),
        userId: currentUserId,
        username: user?.firstName || 'User',
        isSystem: false
      };

      // Emit the message to the server
      socketRef.current.emit('message', messageData);

      // Add to Redux store with isCurrentUser flag for styling
      dispatch(addMessage({
        ...messageData,
        isCurrentUser: true
      }));

      setMessage('');
    } else if (!isConnected) {
      console.error('Not connected to the server');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-gray-100 dark:bg-gray-800">
      <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">Community Chat</h1>
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className="text-sm">{isConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3" ref={messagesEndRef}>
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">No messages yet. Say hello! 👋</p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`p-3 rounded-lg shadow ${msg.isCurrentUser
                ? 'bg-blue-100 dark:bg-blue-900 ml-8'
                : 'bg-white dark:bg-gray-700 mr-8'
                }`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className={`font-semibold ${msg.isCurrentUser
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-blue-600 dark:text-blue-400'
                  }`}>
                  {msg.username || 'Anonymous'}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {msg.timestamp}
                </span>
              </div>
              <p className={`${msg.isCurrentUser
                ? 'text-gray-900 dark:text-gray-100'
                : 'text-gray-800 dark:text-gray-200'
                }`}>
                {msg.text}
              </p>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={sendMessage} className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <div className="flex space-x-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1 p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="Type your message..."
            disabled={!isConnected}
          />
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Are you sure you want to clear all messages?')) {
                  dispatch(clearChat());
                }
              }}
              className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              title="Clear all messages"
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={!message.trim() || !isConnected}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Chat;

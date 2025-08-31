import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  messages: [],
  isConnected: false,
  hasShownWelcome: false,
};

export const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setHasShownWelcome: (state, action) => {
      state.hasShownWelcome = action.payload;
    },
    addMessage: (state, action) => {
      // Don't add duplicate system messages
      const isDuplicateSystem = action.payload.isSystem && 
        state.messages.some(msg => 
          msg.isSystem && 
          msg.text === action.payload.text
        );
      
      if (!isDuplicateSystem) {
        state.messages = [...state.messages, action.payload];
      }
    },
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    setConnectionStatus: (state, action) => {
      state.isConnected = action.payload;
    },
    clearChat: (state) => {
      state.messages = [];
    },
  },
});

export const { addMessage, setMessages, setConnectionStatus, clearChat, setHasShownWelcome } = chatSlice.actions;

export default chatSlice.reducer;

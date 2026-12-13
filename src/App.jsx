import React, { useState } from 'react';
import { Camera, Send, X, Settings, Save, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './markdown.css';

export default function App() {
  // --- STATE MANAGEMENT ---
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [imgPreview, setImgPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  // Settings State (Defaulting to LM Studio's standard port)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [config, setConfig] = useState({
    baseUrl: 'http://localhost:1234/v1', // Default for LM Studio
    modelName: 'local-model'             // Placeholder
  });

  // Temporary state for the settings form (so it doesn't update live)
  const [tempConfig, setTempConfig] = useState({ ...config });

  // --- ACTIONS ---

  const handleCapture = async () => {
    try {
      const base64Data = await window.electronAPI.takeScreenshot();
      if (base64Data) {
        // Change png to jpeg
        setImgPreview(`data:image/jpeg;base64,${base64Data}`);
      } else {
        // If the library returns null, it means Windows blocked it
        alert("Security Block: Windows prevented the screenshot. Try running this app as Administrator or close high-privilege windows.");
      }
    } catch (error) {
      console.error("Capture failed", error);
      alert("An error occurred while capturing the screen.");
    }
  };

  const saveSettings = () => {
    setConfig({ ...tempConfig });
    setIsSettingsOpen(false);
  };

  const sendMessage = async () => {
    if (!input && !imgPreview) return;

    const userMsg = { role: 'user', text: input, image: imgPreview };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setImgPreview(null);
    setLoading(true);

    try {
      const content = imgPreview
        ? [
            ...(input ? [{ type: "text", text: input }] : []),
            { type: "image_url", image_url: { url: imgPreview } }
          ]
        : input;

      const response = await window.electronAPI.chatCompletion(config.baseUrl, {
        model: config.modelName,
        messages: [{
          role: "user",
          content
        }],
      });

      const aiText = response?.choices?.[0]?.message?.content;
      if (typeof aiText !== 'string') {
        throw new Error('The API response did not include assistant text.');
      }

      setMessages(prev => [...prev, { role: 'assistant', text: aiText }]);
    } catch (err) {
      console.error("API Error:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      setMessages(prev => [...prev, { role: 'assistant', text: `Error: ${errorMessage}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white font-sans relative">

      {/* --- TOP BAR (Settings Button) --- */}
      <div className="flex justify-between items-center p-4 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center gap-2 text-blue-400 font-bold">
          <MessageSquare size={20} />
          <span>AI Vision Chat</span>
        </div>
        <button
          onClick={() => { setTempConfig({ ...config }); setIsSettingsOpen(true); }}
          className="p-2 hover:bg-gray-700 rounded-full transition-colors text-gray-400 hover:text-white"
        >
          <Settings size={20} />
        </button>
      </div>

      {/* --- CHAT WINDOW --- */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[70%] p-4 rounded-2xl ${m.role === 'user' ? 'bg-blue-600' : 'bg-gray-800 border border-gray-700'}`}>
              {m.role === 'assistant'
                ? <div className="markdown-response"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown></div>
                : m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
              {m.image && <img src={m.image} alt="captured" className="mt-2 rounded-lg max-w-full h-auto border border-blue-400" />}
            </div>
          </div>
        ))}
        {loading && <div className="text-gray-400 animate-pulse">AI is thinking...</div>}
      </div>

      {/* --- INPUT AREA --- */}
      <div className="p-4 bg-gray-800 border-t border-gray-700">
        {imgPreview && (
          <div className="relative inline-block mb-2">
            <img src={imgPreview} className="h-20 w-20 object-cover rounded border-2 border-blue-500" />
            <button onClick={() => setImgPreview(null)} className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1">
              <X size={14} />
            </button>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button onClick={handleCapture} className="p-2 hover:bg-gray-700 rounded-full text-gray-400 hover:text-blue-400 transition-colors">
            <Camera size={24} />
          </button>

          <input
            className="flex-1 bg-gray-700 border-none rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="Ask about your screen..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          />

          <button onClick={sendMessage} className="p-2 bg-blue-600 hover:bg-blue-500 rounded-full transition-colors">
            <Send size={24} />
          </button>
        </div>
      </div>

      {/* --- SETTINGS MODAL --- */}
      {isSettingsOpen && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 w-full max-w-md p-6 rounded-xl shadow-2xl border border-gray-600">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Connection Settings</h2>
              <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-white">
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">API Base URL</label>
                <input
                  type="text"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 text-white"
                  value={tempConfig.baseUrl}
                  onChange={(e) => setTempConfig({ ...tempConfig, baseUrl: e.target.value })}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Example: http://localhost:1234/v1. Use localhost if LM Studio runs on this Mac.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Model Name</label>
                <input
                  type="text"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 text-white"
                  value={tempConfig.modelName}
                  onChange={(e) => setTempConfig({ ...tempConfig, modelName: e.target.value })}
                />
              </div>

              <button
                onClick={saveSettings}
                className="w-full mt-4 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Save size={18} />
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

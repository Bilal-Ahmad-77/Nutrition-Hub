import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Activity, 
  Heart, 
  MapPin, 
  User, 
  MessageSquare, 
  AlertCircle, 
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Stethoscope,
  Apple,
  Dumbbell,
  Clock,
  ShieldAlert,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserCondition, HealthProfile, DailyPlan, ChatMessage } from './types';

// Mock Constants
const DEFAULT_PROFILE: HealthProfile = {
  id: 'USER_001',
  name: 'User',
  condition: 'GENERAL',
  age: 45,
  weight: 75,
  emergencyContact: {
    name: 'Emergency Contact',
    phone: 'Not Set'
  }
};

const CONDITION_DATA: Record<UserCondition, DailyPlan> = {
  KIDNEY_DISEASE: {
    diet: {
      eat: ['Low-potassium fruits (apples, berries)', 'White bread', 'Cauliflower', 'Egg whites'],
      avoid: ['Dark colas', 'Canned foods', 'Bananas', 'Brown rice']
    },
    exercise: {
      recommendations: ['Walking 30m', 'Light stretching', 'Stationary cycling'],
      precautions: ['Monitor fluid intake', 'Avoid heavy lifting', 'Check blood pressure']
    },
    tips: ['Limit sodium to <2000mg', 'Stay hydrated but watch output', 'Take phosphorus binders with meals']
  },
  HEART_DISEASE: {
    diet: {
      eat: ['Leafy greens', 'Whole grains', 'Berries', 'Fatty fish (Salmon)'],
      avoid: ['Saturated fats', 'Excess salt', 'Processed meats', 'Sugary drinks']
    },
    exercise: {
      recommendations: ['Brisk walking', 'Swimming', 'Interval training (supervised)'],
      precautions: ['Watch for chest pain', 'Stop if dizzy', 'Do not exercise in extreme heat']
    },
    tips: ['Monitor heart rate daily', 'Maintain healthy weight', 'Manage stress through meditation']
  },
  CANCER: {
    diet: {
      eat: ['Crucial nutrients (protein)', 'High-calorie dense foods', 'Hydrating liquids', 'Small frequent meals'],
      avoid: ['Unpasteurized foods', 'Undercooked meat', 'Heavily spiced foods if nauseous']
    },
    exercise: {
      recommendations: ['Yoga', 'Gentle walking', 'Strength training (low weight)'],
      precautions: ['Rest during chemotherapy weeks', 'Avoid public gyms if immunocompromised']
    },
    tips: ['Eat when appetite is highest', 'Keep a symptom journal', 'Prioritize sleep']
  },
  GENERAL: {
    diet: {
      eat: ['Balanced macros', 'Colorful vegetables', 'Clean proteins'],
      avoid: ['Ultra-processed snacks', 'Trans fats']
    },
    exercise: {
      recommendations: ['Mixed cardio and weights'],
      precautions: ['Warm up thoroughly']
    },
    tips: ['Stay active', 'Hydrate properly']
  }
};

interface PatientReminder {
  id: number;
  label: string;
  time: string;
  status: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'care' | 'chat' | 'locator' | 'profile'>('overview');
  const [profile, setProfile] = useState<HealthProfile>(DEFAULT_PROFILE);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [isDiagnosisComplete, setIsDiagnosisComplete] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [userCoords, setUserCoords] = useState<{lat: number, lon: number} | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  
  const clinics = [
    { name: 'Local General Hospital', type: 'Full-Service Medical Hub', dist: userCoords ? 'AUTO_DETECTED' : '1.2km', q: userCoords ? `hospital+near+${userCoords.lat},${userCoords.lon}` : 'hospital+near+Times+Square+New+York' },
    { name: 'Regional Specialty Center', type: 'Specialty Care Center', dist: userCoords ? 'AUTO_DETECTED' : '3.5km', q: userCoords ? `specialist+near+${userCoords.lat},${userCoords.lon}` : 'nephrology+center+near+Times+Square+New+York' },
    { name: 'Wellness Treatment Node', type: 'Cardiac Treatment Facility', dist: userCoords ? 'AUTO_DETECTED' : '5.8km', q: userCoords ? `clinic+near+${userCoords.lat},${userCoords.lon}` : 'cardiology+clinic+near+Times+Square+New+York' }
  ];
  const [selectedClinic, setSelectedClinic] = useState(clinics[0]);
  const [mapSearch, setMapSearch] = useState('');

  // Geolocation effect
  useEffect(() => {
    if (activeTab === 'locator' && !userCoords) {
      detectLocation();
    }
  }, [activeTab]);

  useEffect(() => {
    // Refresh selected clinic when location is found to ensure AUTO_SYNC
    if (userCoords && selectedClinic.name === 'Local General Hospital') {
      setSelectedClinic(clinics[0]);
    }
  }, [userCoords]);

  const detectLocation = () => {
    if (navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = { lat: position.coords.latitude, lon: position.coords.longitude };
          setUserCoords(coords);
          setIsLocating(false);
          
          // AUTO-SYNC: Update selected clinic to the nearest detected healthcare node
          const nearestNode = {
            name: 'Nearest Health Hub',
            type: 'Precision Located Facility',
            dist: 'SCAN_COMPLETE',
            q: `hospital+near+${coords.lat},${coords.lon}`
          };
          setSelectedClinic(nearestNode);
        },
        (error) => {
          console.error("Error detecting location:", error);
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    }
  };

  const handleMapSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (mapSearch.trim()) {
      setSelectedClinic({
        name: mapSearch,
        type: 'User Defined Search',
        dist: 'Searching...',
        q: encodeURIComponent(mapSearch)
      });
    }
  };

  const [reminders, setReminders] = useState<PatientReminder[]>([
    { id: 1, label: "Morning Medication", time: "08:00", status: "PENDING" },
    { id: 2, label: "Hydration Check", time: "12:00", status: "DUE" },
    { id: 3, label: "Evening Health Sync", time: "20:00", status: "WAITING" }
  ]);

  const toggleReminder = (id: number) => {
    setReminders(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, status: r.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED' };
      }
      return r;
    }));
  };

  const navItems = [
    { id: 'overview', icon: Activity, label: 'Home' },
    { id: 'care', icon: Stethoscope, label: 'Wellness' },
    { id: 'chat', icon: MessageSquare, label: 'Assistant' },
    { id: 'locator', icon: MapPin, label: 'Nearby Map' },
    { id: 'profile', icon: User, label: 'Bio Profile' }
  ];

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate authentication
    if (authForm.email && authForm.password) {
      setIsAuthenticated(true);
      setProfile(p => ({ ...p, name: authForm.email.split('@')[0].toUpperCase() }));
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsDiagnosisComplete(false);
    setActiveTab('overview');
    setAuthForm({ email: '', password: '' });
  };

  const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const handleSendMessage = async () => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: input,
        config: {
          systemInstruction: `You are Your Nutrition Assistant, a personal health companion. 
          Provide helpful, general medical guidance, diet tips, and lifestyle advice for a patient with ${profile.condition}. 
          
          STYLE_GUIDE:
          - Use simple, easy-to-understand language.
          - Provide information line-by-line using clear bullet points.
          - Keep it friendly and direct.
          
          CRITICAL: Do not provide a diagnosis. Always include a short disclaimer that you are an AI assistant and they should consult a professional.`
        }
      });

      const modelMsg: ChatMessage = { 
        role: 'model', 
        text: response.text || "SYSTEM_ERROR: CONNECTION_LOST", 
        timestamp: new Date().toISOString() 
      };
      setMessages(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="h-[100dvh] flex flex-col font-mono relative overflow-hidden bg-black flicker text-[#39ff14]">
      <div className="scanline" />
      <div className="crt-overlay" />
      
      {!isAuthenticated ? (
        <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full hazard-border p-6 sm:p-8 bg-black relative my-auto"
          >
            <div className="mb-6 md:mb-8 text-center text-xs">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-[#39ff14] mx-auto flex items-center justify-center mb-4">
                <ShieldAlert size={32} md:size={40} className="text-black" />
              </div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tighter neon-text-toxic">NUTRITION AUTH</h2>
              <p className="text-[10px] md:text-sm font-bold uppercase mt-2">Secure access to your health portal</p>
            </div>

            <form onSubmit={handleAuth} className="space-y-4 md:space-y-6">
              <div className="space-y-1 md:space-y-2">
                <label className="text-[10px] font-bold block uppercase">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  className="w-full bg-black border-2 border-[#39ff14]/50 p-2 md:p-3 focus:outline-none focus:border-[#39ff14] transition-all text-xs md:text-sm"
                  placeholder="your@email.com"
                />
              </div>
              <div className="space-y-1 md:space-y-2">
                <label className="text-[10px] font-bold block uppercase">Password</label>
                <input 
                  type="password" 
                  required
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  className="w-full bg-black border-2 border-[#39ff14]/50 p-2 md:p-3 focus:outline-none focus:border-[#39ff14] transition-all text-xs md:text-sm"
                  placeholder="********"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-center text-[10px] gap-2">
                <button type="button" className="hover:text-white underline">Forgot Password?</button>
                <button 
                  type="button" 
                  onClick={() => setIsSigningUp(!isSigningUp)}
                  className="hover:text-white underline text-center"
                >
                  {isSigningUp ? 'Return to Login' : 'Create New Account'}
                </button>
              </div>

              <button 
                type="submit"
                className="w-full bg-[#39ff14] text-black py-3 md:py-4 font-bold tracking-[0.1em] md:tracking-[0.2em] hover:bg-white transition-all uppercase mt-2 md:mt-4 text-xs md:text-sm"
              >
                {isSigningUp ? 'Create Account' : 'Sign In'}
              </button>
            </form>
          </motion.div>
        </div>
      ) : null}

      {/* Main Header */}
      <header className="border-b border-[#39ff14]/30 p-3 md:p-4 bg-black/90 backdrop-blur-md sticky top-0 z-[110]">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 md:w-8 md:h-8 bg-[#39ff14] flex items-center justify-center">
              <Activity size={16} className="text-black" />
            </div>
            <h1 className="text-sm md:text-xl font-black tracking-tighter neon-text-toxic">Nutrition Hub</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-[9px] text-[#39ff14] font-bold uppercase tracking-widest">System Active</span>
              <span className="text-[8px] text-[#39ff14]/60 uppercase tracking-tighter">Connection Secure</span>
            </div>
            {isAuthenticated && (
              <button 
                onClick={() => setActiveTab('profile')}
                className={`p-2 transition-all border ${activeTab === 'profile' ? 'bg-[#39ff14] text-black border-[#39ff14]' : 'border-[#39ff14]/30 hover:border-[#39ff14] text-[#39ff14]'}`}
              >
                <User size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 md:p-8 overflow-y-auto scrollbar-hide pb-24 md:pb-12">
        {isAuthenticated && isDiagnosisComplete && (
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div className="flex items-center gap-3">
              <motion.button 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => {
                  if (activeTab !== 'overview') {
                    setActiveTab('overview');
                  } else {
                    setIsDiagnosisComplete(false);
                  }
                }}
                className="flex items-center gap-2 text-[10px] md:text-xs font-black bg-[#39ff14] text-black px-4 py-2 hover:bg-white transition-all shadow-[4px_4px_0px_#39ff1444] uppercase"
              >
                <ChevronLeft size={16} strokeWidth={3} />
                {activeTab !== 'overview' ? 'Back to Hub' : 'Reset Diagnosis'}
              </motion.button>

              <motion.button 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => setActiveTab('overview')}
                className={`p-2 border-2 border-[#39ff14] transition-all shadow-[4px_4px_0px_#39ff1422] ${
                  activeTab === 'overview' ? 'bg-[#39ff14] text-black' : 'text-[#39ff14] hover:bg-[#39ff14]/20 hover:text-white'
                }`}
                title="CORE_INTERFACE"
              >
                <Home size={18} />
              </motion.button>
            </div>
            
            {activeTab !== 'overview' && (
              <div className="hidden sm:block text-[10px] font-bold text-[#39ff14]/60 tracking-widest uppercase">
                Location: {activeTab}
              </div>
            )}
          </div>
        )}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div 
              key="overview"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                <MetricCard icon={Heart} label="Heart Rate" value="72" unit="BPM" color="text-[#39ff14]" />
                <MetricCard icon={Activity} label="Blood Pressure" value="120/80" unit="SYS/DIA" color="text-[#39ff14]" />
                <MetricCard icon={TrendingUp} label="Vital Stability" value="Normal" unit="Status" color="text-[#39ff14]" />
                <MetricCard icon={User} label="Hydration" value="Optimal" unit="Level" color="text-[#39ff14]" className="col-span-2 md:col-span-1" />
              </div>

              <div className="hazard-border p-4 sm:p-6 bg-black">
                <h2 className="text-md md:text-lg font-bold mb-4 flex items-center gap-2">
                  <AlertCircle size={18} className="text-[#39ff14]" />
                  Main Condition: {profile.condition === 'KIDNEY_DISEASE' ? 'Kidney Health' : profile.condition === 'HEART_DISEASE' ? 'Heart Health' : profile.condition === 'CANCER' ? 'Oncology' : 'General Health'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                  <div className="space-y-4">
                    <p className="text-sm font-medium leading-relaxed">
                      Your health metrics are currently synchronized and stable. No urgent interventions are required at this time.
                      You can view your personalized treatment plan for further guidance.
                    </p>
                    <button 
                      onClick={() => setActiveTab('care')}
                      className="bg-[#39ff14] text-black px-6 py-2 text-xs font-bold hover:bg-white transition-colors uppercase flex items-center gap-2"
                    >
                      View Treatment Plan <ChevronRight size={14} />
                    </button>
                  </div>
                  <div className="mt-4 md:mt-0 h-32 md:h-40 bg-black border border-[#39ff14]/20 relative overflow-hidden flex flex-col items-center justify-center p-2 md:p-4">
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#39ff14_1px,transparent_1px)] [background-size:20px_20px]" />
                    
                    {/* DNA Helix Animation */}
                    <div className="flex gap-0.5 md:gap-1 h-12 md:h-20 items-center justify-center relative w-full mb-2">
                       {[...Array(12)].map((_, i) => (
                         <motion.div 
                           key={i}
                           animate={{
                             height: [8, 50, 8],
                             opacity: [0.3, 1, 0.3]
                           }}
                           transition={{
                             duration: 2,
                             repeat: Infinity,
                             delay: i * 0.1,
                             ease: "easeInOut"
                           }}
                           className="w-1 md:w-1.5 bg-[#39ff14] rounded-full"
                         />
                       ))}
                       <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[#39ff14]/30 -translate-y-1/2" />
                    </div>

                    <div className="flex flex-col items-center gap-2 z-10 text-center bg-black/60 p-3 border border-[#39ff14]/20 backdrop-blur-sm">
                      <div className="text-sm text-[#39ff14] font-bold tracking-[0.1em] neon-text-toxic uppercase">
                        Full Health Scan: Complete
                      </div>
                      <div className="text-xs text-[#39ff14]/90 font-mono font-bold leading-tight">
                        ACCURACY: 99.8%<br/>
                        STATUS: NO ANOMALIES DETECTED
                      </div>
                    </div>

                    {/* Scanning Bar */}
                    <motion.div 
                      animate={{ top: ['0%', '100%', '0%'] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                      className="absolute left-0 right-0 h-1 bg-[#39ff14]/40 blur-sm pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'care' && (
            <motion.div 
              key="care"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6"
            >
              <div className="space-y-4 md:space-y-6">
                <CareSection 
                  icon={Apple} 
                  title="Nutrition Guide" 
                  items={CONDITION_DATA[profile.condition].diet.eat} 
                  subItems={CONDITION_DATA[profile.condition].diet.avoid}
                  subTitle="Foods to Avoid"
                />
                <CareSection 
                  icon={Dumbbell} 
                  title="Fitness & Activity" 
                  items={CONDITION_DATA[profile.condition].exercise.recommendations} 
                  subItems={CONDITION_DATA[profile.condition].exercise.precautions}
                  subTitle="Safety Precautions"
                />
              </div>
              <div className="space-y-4 md:space-y-6">
                <div className="glitch-border p-4 sm:p-6 bg-black border-2 border-magenta-500/30">
                  <h3 className="text-md md:text-lg font-bold mb-4 flex items-center gap-2 text-magenta-500">
                    <Clock size={18} />
                    Daily Wellness Tips
                  </h3>
                  <ul className="space-y-3 md:space-y-4">
                    {CONDITION_DATA[profile.condition].tips.map((tip, i) => (
                      <li key={i} className="flex gap-3 text-xs md:text-sm border-l-2 border-magenta-500 pl-4 py-1">
                        <span className="font-bold opacity-80">[Tip {i+1}]</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="glitch-border p-4 sm:p-6 bg-cyan-500/5">
                  <h3 className="text-xs md:text-sm font-bold mb-4 flex items-center gap-2 text-cyan-500">
                    <AlertCircle size={14} />
                    Daily Health Reminders
                  </h3>
                  <div className="space-y-2 md:space-y-3">
                    {reminders.map((reminder) => (
                      <ReminderItem 
                        key={reminder.id}
                        label={reminder.label}
                        time={reminder.time}
                        status={reminder.status}
                        onClick={() => toggleReminder(reminder.id)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'chat' && (
             <motion.div 
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 min-h-0 flex flex-col hazard-border bg-black"
             >
                <div className="p-4 border-b border-[#39ff14]/30 flex justify-between items-center bg-black/40">
                  <span className="text-xs font-bold flex items-center gap-2">
                    <MessageSquare size={14} className="text-[#39ff14]" />
                    AI Health Assistant (Online)
                  </span>
                  <div className="text-[10px] text-yellow-500 uppercase font-bold animate-pulse">Notice: General Guidance Only</div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                  {messages.length === 0 && (
                    <div className="text-center py-20 opacity-40">
                      <p className="text-xs">How can I help you today?</p>
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] p-3 text-sm ${
                        m.role === 'user' 
                        ? 'bg-[#39ff14] text-black font-bold' 
                        : 'bg-black border border-[#39ff14]/50 text-[#39ff14]'
                      }`}>
                        <div className="text-[9px] mb-1 opacity-60">[{m.role === 'user' ? 'You' : 'Assistant'}]</div>
                        {m.text}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-black border border-[#39ff14]/50 text-[#39ff14] p-3 text-sm animate-pulse font-bold">
                        <div className="text-[9px] mb-1 opacity-60">[Assistant]</div>
                        Assistant is thinking...
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-[#39ff14]/30 bg-black flex gap-2">
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 bg-black border border-[#39ff14]/30 px-4 py-2 text-sm focus:outline-none focus:border-white placeholder:text-[#39ff14]/30"
                  />
                  <button 
                    onClick={handleSendMessage}
                    className="bg-[#39ff14] text-black px-4 py-2 text-xs font-bold hover:bg-white"
                  >
                    Send
                  </button>
                </div>
             </motion.div>
          )}

          {activeTab === 'locator' && (
            <motion.div 
              key="locator"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 md:space-y-6"
            >
              <div className="hazard-border p-4 sm:p-6 bg-black">
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-6">
                  <h3 className="text-md md:text-lg font-black flex items-center gap-2">
                    <MapPin size={18} className="text-[#39ff14] animate-pulse" />
                    Nearby Wellness Centers
                  </h3>
                  <form onSubmit={handleMapSearch} className="flex flex-col xs:flex-row w-full xl:w-auto gap-2">
                    <button 
                      type="button"
                      onClick={detectLocation}
                      className={`px-3 py-2 text-[9px] font-black uppercase transition-all flex items-center justify-center gap-2 min-w-[120px] ${
                        isLocating ? 'bg-yellow-500 text-black animate-pulse' : 'bg-black border border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black shadow-[4px_4px_0px_#39ff1411]'
                      }`}
                    >
                      <MapPin size={12} />
                      {isLocating ? 'Locating...' : 'Refresh Map'}
                    </button>
                    <div className="flex flex-row w-full gap-2">
                      <input 
                        type="text"
                        value={mapSearch}
                        onChange={(e) => setMapSearch(e.target.value)}
                        placeholder="Search location..."
                        className="flex-1 bg-black border border-[#39ff14]/30 px-3 py-2 text-[10px] focus:outline-none focus:border-[#39ff14] text-[#39ff14] placeholder:text-[#39ff14]/30"
                      />
                      <button type="submit" className="bg-[#39ff14] text-black px-4 py-2 text-[9px] font-black uppercase hover:bg-white shadow-[4px_4px_0px_#ffffff22]">SEARCH</button>
                    </div>
                  </form>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-8">
                  <div className="space-y-2 lg:col-span-1">
                    <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 scrollbar-hide">
                      {clinics.map((h, i) => (
                        <button 
                          key={i} 
                          onClick={() => {
                            setSelectedClinic(h);
                            setMapSearch('');
                          }}
                          className={`min-w-[200px] md:min-w-0 w-full p-3 sm:p-4 bg-black border text-left transition-all cursor-pointer group ${
                            selectedClinic.name === h.name ? 'border-[#39ff14] bg-[#39ff14]/5' : 'border-[#39ff14]/10 hover:border-[#39ff14]'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <div className="text-xs sm:text-sm font-bold group-hover:neon-text-toxic tracking-wider line-clamp-1">{h.name}</div>
                              <div className="text-[8px] sm:text-[9px] font-bold text-slate-500 mt-1 uppercase">{h.type}</div>
                            </div>
                            <div className="text-[10px] text-[#39ff14] underline font-bold whitespace-nowrap">{h.dist}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 p-3 border border-red-500/30 bg-red-500/5 text-[10px] text-red-400 font-bold">
                      [Alert] Heavy traffic reported near the Medical Hub area.
                    </div>
                  </div>
                  <div className="bg-black border-2 border-[#39ff14]/30 h-[250px] sm:h-[300px] md:h-auto lg:aspect-square lg:col-span-2 relative overflow-hidden">
                    <iframe 
                      width="100%" 
                      height="100%" 
                      frameBorder="0" 
                      style={{ border: 0, filter: 'invert(1) hue-rotate(80deg) brightness(0.8) contrast(1.2)' }}
                      src={`https://maps.google.com/maps?q=${selectedClinic.q}&t=&z=15&ie=UTF8&iwloc=B&output=embed`}
                      allowFullScreen
                    ></iframe>
                    <div className="absolute top-2 left-2 bg-black/80 border border-[#39ff14] px-2 py-1 text-[9px] font-bold z-10">
                      Live Map View: {selectedClinic.name}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="max-w-2xl mx-auto space-y-4 md:space-y-6"
            >
              <div className="hazard-border p-4 sm:p-6 md:p-8 bg-black relative">
                <div className="absolute top-4 right-4 w-10 h-10 md:w-12 md:h-12 border border-[#39ff14]/20 flex items-center justify-center text-[8px] md:text-[10px] uppercase">ID</div>
                <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-8">
                  <div className="w-16 h-16 md:w-20 md:h-20 bg-[#39ff14]/10 border border-[#39ff14]/50 flex items-center justify-center">
                    <User size={32} md:size={40} className="text-[#39ff14]" />
                  </div>
                  <div>
                    <h3 className="text-lg md:text-xl font-bold uppercase tracking-widest neon-text-toxic">{profile.name}</h3>
                    <p className="text-[10px] md:text-xs opacity-60">Patient ID: {profile.id}</p>
                  </div>
                </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
                  <ProfileItem label="Main Condition" value={profile.condition.replace('_', ' ')} />
                  <ProfileItem label="Patient Age" value={String(profile.age)} />
                  <ProfileItem label="Weight" value={`${profile.weight} KG`} />
                  <ProfileItem label="Member Since" value="May 2026" />
                </div>

                <div className="mt-6 md:mt-8 pt-6 md:pt-8 border-t border-[#39ff14]/20 space-y-4">
                  <h4 className="text-[10px] md:text-xs font-bold text-yellow-500 mb-2 md:mb-4 tracking-widest uppercase">Emergency Contact</h4>
                  <div className="p-3 md:p-4 bg-yellow-500/10 border border-yellow-500/30">
                    <div className="text-xs md:text-sm font-bold uppercase">{profile.emergencyContact.name}</div>
                    <div className="text-[10px] md:text-xs opacity-80 mt-1">Phone: {profile.emergencyContact.phone}</div>
                  </div>

                  <button 
                    onClick={handleLogout}
                    className="w-full border border-red-500 text-red-500 py-3 md:py-4 text-[10px] md:text-xs font-bold tracking-[0.2em] md:tracking-[0.3em] hover:bg-red-500 hover:text-black transition-all uppercase"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Nav Rail / Bottom Bar */}
      {isAuthenticated && isDiagnosisComplete && (
        <div className="fixed bottom-0 left-0 right-0 z-[110] bg-black/90 backdrop-blur-md border-t border-[#39ff14]/30 p-2">
          <nav className="max-w-xl mx-auto flex justify-around items-center">
            {navItems.filter(item => item.id !== 'profile').map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`flex flex-col items-center gap-1 p-2 min-w-[60px] transition-all relative ${
                  activeTab === item.id ? 'text-[#39ff14]' : 'text-slate-600 hover:text-[#39ff14]/50'
                }`}
              >
                <item.icon size={18} className={activeTab === item.id ? 'animate-pulse' : ''} />
                <span className="text-[8px] md:text-[10px] font-black tracking-widest uppercase">{item.label}</span>
                {activeTab === item.id && (
                  <motion.div layoutId="nav-glow" className="absolute inset-0 bg-[#39ff14]/5 blur-md -z-10" />
                )}
              </button>
            ))}
          </nav>
        </div>
      )}

      {/* Modal for Condition Selection (Initial Setup) */}
      {!isDiagnosisComplete && isAuthenticated && (
        <div className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md lg:max-w-4xl w-full hazard-border p-6 sm:p-10 lg:p-16 bg-black relative my-auto shadow-[0px_0px_50px_rgba(57,255,20,0.1)]"
          >
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
            <div className="relative z-10">
              <div className="mb-8 lg:mb-12">
                <h2 className="text-2xl md:text-4xl lg:text-5xl font-black mb-3 flex items-center gap-4 neon-text-toxic tracking-tighter">
                  <ShieldAlert size={40} className="text-[#39ff14] animate-pulse" />
                  WELCOME
                </h2>
                <p className="text-[10px] md:text-sm lg:text-base opacity-70 uppercase tracking-[0.2em] max-w-2xl leading-relaxed">
                  Please select your primary biological condition to synchronize the Nutrition CORE with your health requirements.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 mb-8 lg:mb-12">
                {(['KIDNEY_DISEASE', 'HEART_DISEASE', 'CANCER', 'GENERAL'] as UserCondition[]).map(c => (
                  <button 
                    key={c}
                    onClick={() => {
                      setProfile(p => ({ ...p, condition: c, name: 'Active User' }));
                    }}
                    className={`w-full p-4 lg:p-8 border-2 text-left transition-all relative group h-full ${
                      profile.condition === c 
                      ? 'bg-[#39ff14] text-black border-[#39ff14] shadow-[8px_8px_0px_rgba(57,255,20,0.2)]' 
                      : 'border-[#39ff14]/20 hover:border-[#39ff14]/60 text-[#39ff14]/60 bg-white/5'
                    }`}
                  >
                    <div className="text-xs md:text-lg lg:text-xl font-black uppercase tracking-tighter mb-1">{c.replace('_', ' ')}</div>
                    <div className="text-[9px] md:text-[10px] opacity-60 font-bold uppercase tracking-widest">
                      {profile.condition === c ? 'Protocol Selected' : 'Available Sync'}
                    </div>
                    <div className="absolute top-4 right-4 opacity-20">
                      <ChevronRight size={24} />
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-col lg:flex-row gap-6 items-center">
                <button 
                  onClick={() => setIsDiagnosisComplete(true)}
                  className="w-full lg:w-2/3 bg-[#39ff14] text-black p-4 lg:p-8 font-black tracking-[0.3em] transition-all uppercase hover:bg-white text-xs md:text-sm lg:text-xl shadow-[10px_10px_0px_rgba(57,255,20,0.1)]"
                >
                  Confirm & Initialize
                </button>
                <div className="hidden lg:flex flex-col gap-1 text-[10px] opacity-40 font-bold uppercase tracking-widest text-right">
                  <span>Connection: Secure</span>
                  <span>Latency: 12ms</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, unit, color, className = "" }: any) {
  return (
    <div className={`hazard-border p-3 sm:p-4 bg-black hover:bg-[#39ff14]/10 transition-colors ${className}`}>
      <div className="flex justify-between items-start mb-1 md:mb-2">
        <Icon size={14} md:size={16} className={color} />
        <span className="text-[8px] md:text-xs font-black tracking-widest uppercase opacity-70 text-right">{label}</span>
      </div>
      <div className="text-md sm:text-xl md:text-3xl font-black tracking-tighter tabular-nums flex items-baseline gap-1 lg:gap-2 neon-text-toxic">
        {value}
        <span className="text-[7px] md:text-xs font-black opacity-70 font-normal uppercase">{unit}</span>
      </div>
    </div>
  );
}

function CareSection({ icon: Icon, title, items, subItems, subTitle }: any) {
  return (
    <div className="hazard-border p-4 sm:p-6 bg-black">
      <div className="flex items-center gap-3 mb-3 md:mb-6">
        <div className="p-1.5 md:p-2 bg-[#39ff14]/10 shrink-0">
          <Icon size={18} md:size={20} className="text-[#39ff14]" />
        </div>
        <h3 className="text-xs md:text-md font-black tracking-widest uppercase">{title}</h3>
      </div>
      
      <div className="space-y-4 md:space-y-6">
        <div>
          <div className="text-[10px] md:text-xs font-bold text-[#39ff14] mb-2 tracking-widest uppercase">Action Plan</div>
          <ul className="space-y-1.5 md:space-y-2">
            {items.map((item: any, i: any) => (
              <li key={i} className="text-xs md:text-sm flex items-start gap-2 font-medium">
                <ChevronRight size={12} className="text-[#39ff14] shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        
        <div>
          <div className="text-[10px] md:text-xs font-bold text-[#39ff14] mb-2 tracking-widest uppercase">{subTitle}</div>
          <ul className="space-y-1.5 md:space-y-2">
            {subItems.map((item: any, i: any) => (
              <li key={i} className="text-xs md:text-sm flex items-start gap-2 font-medium opacity-70">
                <AlertCircle size={10} className="text-magenta-500 shrink-0 mt-1" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ProfileItem({ label, value }: { label: string, value: string }) {
  return (
    <div className="p-3 md:p-4 bg-[#39ff14]/5 border border-[#39ff14]/10">
      <div className="text-[8px] md:text-[10px] font-black opacity-50 mb-1 uppercase tracking-widest">{label}</div>
      <div className="text-xs md:text-sm font-bold uppercase truncate">{value}</div>
    </div>
  );
}

interface ReminderItemProps {
  label: string;
  time: string;
  status: string;
  onClick: () => void;
}

const ReminderItem: React.FC<ReminderItemProps> = ({ label, time, status, onClick }) => {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex justify-between items-center p-3 border-2 transition-all group ${
        status === 'COMPLETED' 
          ? 'bg-[#39ff14]/10 border-[#39ff14]/30 opacity-60' 
          : 'bg-black border-[#39ff14]/40 hover:border-[#39ff14]'
      }`}
    >
      <div className="text-left">
        <div className={`text-xs font-bold transition-all ${status === 'COMPLETED' ? 'line-through' : ''}`}>{label}</div>
        <div className="text-[10px] font-bold opacity-80">Scheduled Time: {time}</div>
      </div>
      <div className={`text-[10px] font-bold px-2 py-1 border-2 transition-all ${
        status === 'PENDING' ? 'border-yellow-500 text-yellow-500' : 
        status === 'DUE' ? 'border-red-500 text-red-500 animate-pulse font-black' : 
        status === 'COMPLETED' ? 'border-[#39ff14] bg-[#39ff14] text-black' :
        'border-slate-500 text-slate-500'
      }`}>
        {status}
      </div>
    </button>
  );
};

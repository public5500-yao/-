
import React, { useState, useEffect } from 'react';
import { Language, AppMode, HistoryItem } from './types';
import Translator from './components/Translator';
import LiveMode from './components/LiveMode';
import ImageTranslator from './components/ImageTranslator';
import { 
  Languages, 
  Mic2, 
  Camera, 
  History as HistoryIcon, 
  Settings, 
  Info,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('text');
  const [sourceLang, setSourceLang] = useState<Language>(Language.ITALIAN);
  const [targetLang, setTargetLang] = useState<Language>(Language.CHINESE);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const swapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  };

  const addToHistory = (item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
    const newItem: HistoryItem = {
      ...item,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
    };
    setHistory(prev => [newItem, ...prev].slice(0, 20));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden bg-white border-b px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-600 p-1.5 rounded-lg">
            <Languages className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-slate-800 tracking-tight">靈橋 Ponte</span>
        </div>
        <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600">
          <Menu className="w-6 h-6" />
        </button>
      </header>

      {/* Desktop & Mobile Sidebar */}
      <aside className={`
        fixed inset-0 z-[60] transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        w-full max-w-[280px] bg-white border-r flex flex-col
      `}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl shadow-lg shadow-emerald-200">
              <Languages className="text-white w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-slate-900 leading-tight text-xl">靈橋</span>
              <span className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Ponte Linguistico</span>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1 text-slate-400">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 py-4">
          <NavButton 
            active={mode === 'text'} 
            onClick={() => { setMode('text'); setIsSidebarOpen(false); }}
            icon={<Languages className="w-5 h-5" />}
            label="文字翻譯"
          />
          <NavButton 
            active={mode === 'voice'} 
            onClick={() => { setMode('voice'); setIsSidebarOpen(false); }}
            icon={<Mic2 className="w-5 h-5" />}
            label="即時對話"
          />
          <NavButton 
            active={mode === 'image'} 
            onClick={() => { setMode('image'); setIsSidebarOpen(false); }}
            icon={<Camera className="w-5 h-5" />}
            label="視覺翻譯"
          />
          
          <div className="pt-8 pb-2 px-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">最近紀錄</span>
          </div>
          
          <div className="space-y-1 overflow-y-auto max-h-[300px]">
            {history.length > 0 ? history.map((item) => (
              <button 
                key={item.id} 
                className="w-full text-left p-3 rounded-xl hover:bg-slate-50 transition-colors group"
              >
                <p className="text-sm font-medium text-slate-700 truncate">{item.sourceText}</p>
                <p className="text-xs text-slate-400 truncate">{item.translatedText}</p>
              </button>
            )) : (
              <div className="p-4 text-center">
                <HistoryIcon className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                <p className="text-xs text-slate-400">目前尚無翻譯紀錄</p>
              </div>
            )}
          </div>
        </nav>

        <div className="p-4 border-t space-y-2">
          <NavButton 
            active={false} 
            icon={<Settings className="w-5 h-5" />}
            label="設定"
          />
          <NavButton 
            active={false} 
            icon={<Info className="w-5 h-5" />}
            label="文化指南"
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <div className="flex-1 overflow-y-auto p-4 md:p-10">
          <div className="max-w-4xl mx-auto w-full">
            <header className="mb-8 hidden md:block">
              <h1 className="text-3xl font-bold text-slate-900 mb-2">
                {mode === 'text' && "文字翻譯"}
                {mode === 'voice' && "即時語音對話"}
                {mode === 'image' && "視覺內容翻譯"}
              </h1>
              <p className="text-slate-500 font-medium">
                精準連接義大利語與中文，跨越語言與文化隔閡。
              </p>
            </header>

            {mode === 'text' && (
              <Translator 
                sourceLang={sourceLang} 
                targetLang={targetLang} 
                onSwap={swapLanguages}
                onComplete={addToHistory}
              />
            )}
            {mode === 'voice' && (
              <LiveMode 
                sourceLang={sourceLang} 
                targetLang={targetLang} 
                onSwap={swapLanguages}
              />
            )}
            {mode === 'image' && (
              <ImageTranslator 
                targetLang={targetLang} 
                onComplete={addToHistory}
              />
            )}
          </div>
        </div>

        {/* Global Footer / Mobile Tab Bar */}
        <div className="md:hidden bg-white border-t px-6 py-3 flex items-center justify-around sticky bottom-0 z-50">
          <MobileTab active={mode === 'text'} icon={<Languages />} onClick={() => setMode('text')} />
          <MobileTab active={mode === 'voice'} icon={<Mic2 />} onClick={() => setMode('voice')} />
          <MobileTab active={mode === 'image'} icon={<Camera />} onClick={() => setMode('image')} />
        </div>
      </main>
      
      {/* Background patterns */}
      <div className="fixed top-0 right-0 -z-10 w-96 h-96 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 transform translate-x-1/2 -translate-y-1/2"></div>
      <div className="fixed bottom-0 left-0 -z-10 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 transform -translate-x-1/2 translate-y-1/2"></div>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean, icon: React.ReactNode, label: string, onClick?: () => void }> = ({ active, icon, label, onClick }) => (
  <button 
    onClick={onClick}
    className={`
      w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 group
      ${active ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-600'}
    `}
  >
    <span className={`${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'}`}>
      {icon}
    </span>
    <span className="flex-1 text-left">{label}</span>
    {active && <ChevronRight className="w-4 h-4 opacity-50" />}
  </button>
);

const MobileTab: React.FC<{ active: boolean, icon: React.ReactNode, onClick: () => void }> = ({ active, icon, onClick }) => (
  <button 
    onClick={onClick}
    className={`p-3 rounded-2xl transition-all ${active ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400'}`}
  >
    {React.cloneElement(icon as React.ReactElement, { className: 'w-6 h-6' })}
  </button>
);

export default App;

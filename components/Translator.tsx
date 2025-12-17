
import React, { useState, useCallback } from 'react';
import { Language, TranslationResult } from '../types';
import { translateText, generateSpeech, decodeAudio, decodeAudioDataToBuffer } from '../services/gemini';
import { 
  ArrowLeftRight, 
  Volume2, 
  Copy, 
  Share2, 
  CheckCircle2, 
  Loader2,
  BookOpen,
  HelpCircle,
  Lightbulb,
  Languages
} from 'lucide-react';

interface Props {
  sourceLang: Language;
  targetLang: Language;
  onSwap: () => void;
  onComplete: (item: { sourceText: string; translatedText: string; sourceLang: Language; targetLang: Language }) => void;
}

const Translator: React.FC<Props> = ({ sourceLang, targetLang, onSwap, onComplete }) => {
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setIsTranslating(true);
    try {
      const translation = await translateText(inputText, sourceLang, targetLang);
      setResult(translation);
      onComplete({
        sourceText: inputText,
        translatedText: translation.translatedText,
        sourceLang,
        targetLang
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSpeech = async (text: string, lang: Language) => {
    if (isPlaying) return;
    setIsPlaying(true);
    try {
      const audioData = await generateSpeech(text, lang);
      if (audioData) {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const decoded = decodeAudio(audioData);
        const buffer = await decodeAudioDataToBuffer(decoded, audioCtx, 24000, 1);
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.onended = () => setIsPlaying(false);
        source.start();
      }
    } catch (e) {
      setIsPlaying(false);
    }
  };

  const copyToClipboard = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Language Header */}
      <div className="flex items-center justify-between bg-white p-2 rounded-2xl shadow-sm border border-slate-100 mb-4">
        <div className="flex-1 flex justify-center py-2 px-4 rounded-xl">
          <span className="font-bold text-slate-800">{sourceLang === Language.ITALIAN ? '義大利語' : '中文 (繁體)'}</span>
        </div>
        <button 
          onClick={onSwap}
          className="p-3 bg-slate-50 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors"
        >
          <ArrowLeftRight className="w-5 h-5" />
        </button>
        <div className="flex-1 flex justify-center py-2 px-4 rounded-xl">
          <span className="font-bold text-slate-800">{targetLang === Language.ITALIAN ? '義大利語' : '中文 (繁體)'}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Input Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col min-h-[300px] focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`在此輸入${sourceLang === Language.ITALIAN ? '義大利文' : '中文'}內容...`}
            className="flex-1 p-6 text-xl md:text-2xl text-slate-800 resize-none focus:outline-none placeholder:text-slate-300 font-medium"
          />
          <div className="p-4 bg-slate-50 border-t flex justify-between items-center">
            <div className="flex gap-2">
              <button 
                onClick={() => handleSpeech(inputText, sourceLang)}
                disabled={!inputText || isPlaying}
                title="語音播放"
                className="p-2.5 rounded-xl hover:bg-white text-slate-500 hover:text-emerald-600 transition-all disabled:opacity-30"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={handleTranslate}
              disabled={isTranslating || !inputText}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-md shadow-emerald-200 flex items-center gap-2 disabled:opacity-50"
            >
              {isTranslating ? <Loader2 className="w-5 h-5 animate-spin" /> : '立即翻譯'}
            </button>
          </div>
        </div>

        {/* Output Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col min-h-[300px]">
          <div className="flex-1 p-6 overflow-y-auto">
            {!result ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-300">
                <Languages className="w-12 h-12 mb-3 opacity-20" />
                <p className="font-medium">等待翻譯中...</p>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="text-xl md:text-2xl font-bold text-slate-900 leading-relaxed">
                  {result.translatedText}
                </div>
                {result.pronunciation && (
                  <div className="flex items-center gap-2 text-emerald-600 font-medium bg-emerald-50 w-fit px-3 py-1 rounded-lg text-sm italic">
                    <BookOpen className="w-3.5 h-3.5" />
                    發音指引：{result.pronunciation}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="p-4 bg-slate-50 border-t flex justify-between items-center">
            <div className="flex gap-1">
              <button 
                onClick={() => handleSpeech(result?.translatedText || '', targetLang)}
                disabled={!result || isPlaying}
                title="播放翻譯結果"
                className="p-2.5 rounded-xl hover:bg-white text-slate-500 hover:text-emerald-600 transition-all disabled:opacity-30"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              <button 
                onClick={copyToClipboard}
                disabled={!result}
                title="複製文字"
                className="p-2.5 rounded-xl hover:bg-white text-slate-500 hover:text-emerald-600 transition-all disabled:opacity-30 relative"
              >
                {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Copy className="w-5 h-5" />}
              </button>
              <button 
                disabled={!result}
                title="分享"
                className="p-2.5 rounded-xl hover:bg-white text-slate-500 hover:text-emerald-600 transition-all disabled:opacity-30"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Insights */}
      {result && (
        <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-emerald-50/50 rounded-3xl p-6 border border-emerald-100">
            <div className="flex items-center gap-2 text-emerald-800 font-bold mb-3">
              <Lightbulb className="w-5 h-5" />
              文化洞察與補充
            </div>
            <p className="text-emerald-900/70 text-sm leading-relaxed whitespace-pre-wrap">
              {result.culturalNotes || "此翻譯採用了符合情境的常用表達方式，並考慮到了文化語境。"}
            </p>
          </div>

          <div className="bg-slate-900 rounded-3xl p-6 text-white">
            <div className="flex items-center gap-2 font-bold mb-4 opacity-80">
              <HelpCircle className="w-5 h-5" />
              例句與用法參考
            </div>
            <div className="space-y-4">
              {result.examples && result.examples.length > 0 ? result.examples.map((ex, idx) => (
                <div key={idx} className="group cursor-pointer">
                  <p className="text-sm font-medium mb-1 group-hover:text-emerald-400 transition-colors">{ex.original}</p>
                  <p className="text-xs text-slate-400">{ex.translated}</p>
                </div>
              )) : (
                <p className="text-sm text-slate-400 italic">目前無提供相關例句。</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Translator;

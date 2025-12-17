
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Language } from '../types';
import { encodeAudio, decodeAudio, decodeAudioDataToBuffer } from '../services/gemini';
import { Mic, MicOff, Volume2, ArrowLeftRight, Activity, MessageCircle } from 'lucide-react';

interface Props {
  sourceLang: Language;
  targetLang: Language;
  onSwap: () => void;
}

const LiveMode: React.FC<Props> = ({ sourceLang, targetLang, onSwap }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcriptions, setTranscriptions] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [status, setStatus] = useState<string>('待命');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const toggleSession = async () => {
    if (isActive) {
      stopSession();
    } else {
      startSession();
    }
  };

  const startSession = async () => {
    setIsActive(true);
    setStatus('正在初始化 AI...');
    setTranscriptions([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const inputAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = inputAudioCtx;
      outputAudioContextRef.current = outputAudioCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setStatus('正在聆聽中...');
            const source = inputAudioCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmData = encodeAudio(new Uint8Array(int16.buffer));
              
              sessionPromise.then(session => {
                session.sendRealtimeInput({ 
                  media: { data: pcmData, mimeType: 'audio/pcm;rate=16000' } 
                });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setTranscriptions(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === 'model') {
                  return [...prev.slice(0, -1), { role: 'model', text: last.text + text }];
                }
                return [...prev, { role: 'model', text }];
              });
            }
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              setTranscriptions(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === 'user') {
                  return [...prev.slice(0, -1), { role: 'user', text: last.text + text }];
                }
                return [...prev, { role: 'user', text }];
              });
            }

            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioCtx) {
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioCtx.currentTime);
              const decoded = decodeAudio(base64Audio);
              const buffer = await decodeAudioDataToBuffer(decoded, outputAudioCtx);
              const source = outputAudioCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputAudioCtx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Session error:', e);
            stopSession();
          },
          onclose: () => {
            setIsActive(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `You are a real-time interpreter. 
            User Language: ${sourceLang === Language.ITALIAN ? 'Italian' : 'Chinese'}
            Target Language: ${targetLang === Language.ITALIAN ? 'Italian' : 'Chinese'}
            Translate everything heard immediately and naturally. Stay in the target language.`,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          outputAudioTranscription: {},
          inputAudioTranscription: {}
        }
      });
      
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setIsActive(false);
      setStatus('麥克風權限被拒絕或發生錯誤');
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsActive(false);
    setStatus('待命');
  };

  useEffect(() => {
    return () => stopSession();
  }, []);

  return (
    <div className="flex flex-col h-full max-h-[600px] gap-6">
      <div className="flex items-center justify-between bg-white p-2 rounded-2xl shadow-sm border border-slate-100 mb-4">
        <div className="flex-1 text-center py-2">
          <span className="font-bold text-slate-800">{sourceLang === Language.ITALIAN ? '義大利語' : '中文'}</span>
        </div>
        <button onClick={onSwap} className="p-3 bg-slate-50 rounded-xl text-emerald-600">
          <ArrowLeftRight className="w-5 h-5" />
        </button>
        <div className="flex-1 text-center py-2">
          <span className="font-bold text-slate-800">{targetLang === Language.ITALIAN ? '義大利語' : '中文'}</span>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-sm p-6 overflow-hidden flex flex-col relative">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {transcriptions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
              <MessageCircle className="w-16 h-16 mb-4 opacity-10" />
              <p className="font-medium text-slate-400">點擊按鈕開始對話翻譯</p>
            </div>
          ) : (
            transcriptions.map((t, i) => (
              <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`
                  max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed
                  ${t.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-800'}
                `}>
                  {t.text}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Status Indicator */}
        <div className="mt-4 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
          系統狀態：{status}
        </div>
      </div>

      <div className="flex justify-center pb-6">
        <button
          onClick={toggleSession}
          className={`
            group relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 transform active:scale-95
            ${isActive ? 'bg-rose-500 shadow-xl shadow-rose-200' : 'bg-emerald-600 shadow-xl shadow-emerald-200 hover:scale-105'}
          `}
        >
          {isActive ? (
            <MicOff className="w-8 h-8 text-white" />
          ) : (
            <Mic className="w-8 h-8 text-white" />
          )}
          
          {isActive && (
            <div className="absolute -inset-2 border-2 border-rose-500/30 rounded-full animate-ping pointer-events-none" />
          )}
        </button>
      </div>

      <div className="bg-blue-50 p-4 rounded-2xl flex items-start gap-3">
        <Activity className="w-5 h-5 text-blue-500 mt-0.5" />
        <p className="text-xs text-blue-700 leading-relaxed">
          <strong>提示：</strong> 即時對話模式使用 Gemini 原生音訊 API，提供超低延遲體驗。直接對著麥克風說話，系統將自動以目標語言回應。
        </p>
      </div>
    </div>
  );
};

export default LiveMode;
